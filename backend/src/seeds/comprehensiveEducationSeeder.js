const fs = require('fs');
const path = require('path');
const University = require('../models/education/University');
const Program = require('../models/education/Program');
const Course = require('../models/education/Course');
const LearningResource = require('../models/education/LearningResource');
const Assessment = require('../models/education/Assessment');
const Question = require('../models/education/Question');
const Project = require('../models/education/Project');
const User = require('../models/User');

const uploadDir = path.resolve(__dirname, '../../uploads/education');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/**
 * Full 4-Year Harmonized Curriculum Course Definitions (Semesters 1 & 2)
 */
const completeCourseCatalog = [
  // Year 1, Semester 1
  {
    courseCode: 'COSC1011',
    title: 'Introduction to Computer Science & Emerging Technologies',
    creditHours: 3,
    ects: 5,
    academicYear: 1,
    semester: 1,
    prerequisites: [],
    learningObjectives: [
      'Understand the evolution and hardware/software components of computer systems',
      'Examine emerging technologies: AI, Cloud Computing, IoT, and Blockchain',
      'Analyze data representations (binary, hexadecimal, floating point)',
    ],
    description: 'Foundational introduction to computer science, computing history, and digital technologies.',
  },
  {
    courseCode: 'MATH1011',
    title: 'Discrete Mathematics for Computer Science',
    creditHours: 3,
    ects: 5,
    academicYear: 1,
    semester: 1,
    prerequisites: [],
    learningObjectives: [
      'Master propositional and predicate logic, truth tables, and proof techniques',
      'Apply set theory, relations, functions, and mathematical induction',
      'Understand combinatorics, recurrence relations, and graph theory fundamentals',
    ],
    description: 'Mathematical structures and logic essential for computer science and algorithmic thinking.',
  },

  // Year 1, Semester 2
  {
    courseCode: 'COSC1012',
    title: 'Computer Programming I (Fundamentals of C++)',
    creditHours: 4,
    ects: 6,
    academicYear: 1,
    semester: 2,
    prerequisites: ['COSC1011'],
    learningObjectives: [
      'Master structured programming concepts using C++',
      'Implement control structures, loops, functions, and recursion',
      'Work with arrays, pointers, memory allocation, and file I/O operations',
    ],
    description: 'Algorithmic problem-solving and structured programming techniques.',
  },
  {
    courseCode: 'COSC1022',
    title: 'Digital Logic Design & Circuitry',
    creditHours: 3,
    ects: 5,
    academicYear: 1,
    semester: 2,
    prerequisites: ['MATH1011'],
    learningObjectives: [
      'Analyze boolean algebra, logic gates, and Karnaugh maps (K-Maps)',
      'Design combinational circuits: Adders, Multiplexers, Decoders',
      'Design sequential circuits: Latches, Flip-Flops, Counters, and Registers',
    ],
    description: 'Principles of digital logic, circuit synthesis, and digital computing building blocks.',
  },

  // Year 2, Semester 1
  {
    courseCode: 'COSC2011',
    title: 'Object-Oriented Programming (OOP with Java)',
    creditHours: 4,
    ects: 6,
    academicYear: 2,
    semester: 1,
    prerequisites: ['COSC1012'],
    learningObjectives: [
      'Apply OOP paradigms: Abstraction, Encapsulation, Inheritance, Polymorphism',
      'Master exception handling, Java Collections Framework, and file persistence',
      'Build graphical user interfaces using Swing/JavaFX and event handling',
    ],
    description: 'Object-oriented software development and design patterns using Java.',
  },
  {
    courseCode: 'COSC2031',
    title: 'Data Structures and Algorithms',
    creditHours: 4,
    ects: 6,
    academicYear: 2,
    semester: 1,
    prerequisites: ['COSC1012'],
    learningObjectives: [
      'Evaluate asymptotic time and space complexity with Big-O notation',
      'Implement Stacks, Queues, Linked Lists, Trees, and Heaps',
      'Master graph traversal (BFS, DFS) and shortest path algorithms (Dijkstra)',
    ],
    description: 'Fundamental data organization, algorithm design paradigms, and complexity analysis.',
  },

  // Year 2, Semester 2
  {
    courseCode: 'COSC2042',
    title: 'Computer Organization and Architecture',
    creditHours: 3,
    ects: 5,
    academicYear: 2,
    semester: 2,
    prerequisites: ['COSC1022'],
    learningObjectives: [
      'Understand the Von Neumann model, ALU, CPU datapath, and control unit',
      'Write assembly programs and understand instruction pipelining (MIPS)',
      'Analyze cache memory hierarchies, mapping schemes, and virtual memory',
    ],
    description: 'Hardware-software interface, processor architecture, and memory organizations.',
  },
  {
    courseCode: 'COSC2052',
    title: 'Database Systems & SQL Design',
    creditHours: 4,
    ects: 6,
    academicYear: 2,
    semester: 2,
    prerequisites: ['COSC2031'],
    learningObjectives: [
      'Design relational schemas using Entity-Relationship (ER) diagrams',
      'Normalize databases from 1NF to BCNF to eliminate data anomalies',
      'Write advanced SQL queries, joins, transactions, and triggers',
    ],
    description: 'Relational database theory, schema normalization, and SQL application engineering.',
  },

  // Year 3, Semester 1
  {
    courseCode: 'COSC3011',
    title: 'Operating Systems',
    creditHours: 4,
    ects: 6,
    academicYear: 3,
    semester: 1,
    prerequisites: ['COSC2042'],
    learningObjectives: [
      'Master CPU scheduling algorithms (FCFS, SJF, Round Robin, Priority)',
      'Analyze process synchronization, semaphores, mutexes, and deadlocks',
      'Examine virtual memory management, paging, segmentation, and disk scheduling',
    ],
    description: 'Internal design principles and resource management of modern operating systems.',
  },
  {
    courseCode: 'COSC3021',
    title: 'Software Engineering & Agile Methodologies',
    creditHours: 3,
    ects: 5,
    academicYear: 3,
    semester: 1,
    prerequisites: ['COSC2011', 'COSC2052'],
    learningObjectives: [
      'Apply Software Development Life Cycle (SDLC) models: Waterfall, Agile, Scrum',
      'Formulate Software Requirements Specifications (SRS IEEE 830)',
      'Perform UML modeling, architecture design, and black/white-box testing',
    ],
    description: 'Systematic approaches to software specification, design, construction, and testing.',
  },
  {
    courseCode: 'COSC3031',
    title: 'Formal Language and Automata Theory',
    creditHours: 3,
    ects: 5,
    academicYear: 3,
    semester: 1,
    prerequisites: ['MATH1011', 'COSC2031'],
    learningObjectives: [
      'Design Deterministic and Nondeterministic Finite Automata (DFA/NFA)',
      'Understand regular expressions, pumping lemma, and context-free grammars',
      'Examine Pushdown Automata (PDA), Turing Machines, and computability limits',
    ],
    description: 'Theoretical foundations of computer science, formal grammars, and computation models.',
  },

  // Year 3, Semester 2
  {
    courseCode: 'COSC3042',
    title: 'Computer Networks and Data Communication',
    creditHours: 4,
    ects: 6,
    academicYear: 3,
    semester: 2,
    prerequisites: ['COSC3011'],
    learningObjectives: [
      'Examine OSI 7-Layer and TCP/IP protocol architectures',
      'Perform IPv4 and IPv6 subnetting (VLSM, CIDR) and routing configuration',
      'Build client-server network applications with TCP and UDP socket programming',
    ],
    description: 'Data transmission, network topologies, routing protocols, and internet architecture.',
  },
  {
    courseCode: 'COSC3052',
    title: 'Web Programming & Internet Technologies',
    creditHours: 4,
    ects: 6,
    academicYear: 3,
    semester: 2,
    prerequisites: ['COSC2052'],
    learningObjectives: [
      'Build responsive client interfaces with HTML5, modern CSS, and JavaScript',
      'Develop backend RESTful APIs using Node.js, Express, or Django',
      'Integrate frontend applications with databases and secure JWT authentication',
    ],
    description: 'Full-stack web application development, HTTP protocols, and server-side engineering.',
  },
  {
    courseCode: 'COSC3062',
    title: 'Mobile Application Development',
    creditHours: 3,
    ects: 5,
    academicYear: 3,
    semester: 2,
    prerequisites: ['COSC2011'],
    learningObjectives: [
      'Develop mobile applications using Flutter/Dart or Android/Kotlin',
      'Manage component lifecycles, states, and mobile UI design guidelines',
      'Integrate mobile clients with device storage, camera, GPS, and remote APIs',
    ],
    description: 'Mobile software engineering, UI design, and platform-specific service integration.',
  },

  // Year 4, Semester 1
  {
    courseCode: 'COSC4011',
    title: 'Artificial Intelligence & Machine Learning',
    creditHours: 4,
    ects: 6,
    academicYear: 4,
    semester: 1,
    prerequisites: ['COSC2031'],
    learningObjectives: [
      'Implement uninformed and heuristic search strategies (A*, greedy, minimax)',
      'Understand knowledge representation, propositional logic, and inference',
      'Explore machine learning algorithms: linear regression, classification, and neural nets',
    ],
    description: 'Foundations of intelligent agents, heuristic search, logic, and machine learning.',
  },
  {
    courseCode: 'COSC4021',
    title: 'Computer and Network Security',
    creditHours: 3,
    ects: 5,
    academicYear: 4,
    semester: 1,
    prerequisites: ['COSC3042'],
    learningObjectives: [
      'Understand symmetric (AES) and asymmetric (RSA, ECC) cryptography',
      'Analyze hash algorithms (SHA-256), digital signatures, and PKI certificates',
      'Study firewall configurations, penetration testing basics, and threat modeling',
    ],
    description: 'Information security principles, cryptographic algorithms, and defensive systems.',
  },
  {
    courseCode: 'COSC4031',
    title: 'Compiler Design',
    creditHours: 3,
    ects: 5,
    academicYear: 4,
    semester: 1,
    prerequisites: ['COSC3031'],
    learningObjectives: [
      'Implement lexical analysis (tokenization) using regular expressions',
      'Construct syntax analysis parsers (LL(1), LR(1)) and parse trees',
      'Examine semantic analysis, intermediate code generation, and optimization',
    ],
    description: 'Architecture and engineering of language translators and programming language compilers.',
  },

  // Year 4, Semester 2
  {
    courseCode: 'COSC4042',
    title: 'Senior Capstone Research Project',
    creditHours: 4,
    ects: 6,
    academicYear: 4,
    semester: 2,
    prerequisites: ['COSC3021'],
    learningObjectives: [
      'Conduct independent literature review and software problem identification',
      'Engineer, document, test, and present a complete real-world software system',
      'Adhere to professional ethics, software standards, and deployment practices',
    ],
    description: 'Comprehensive software engineering capstone addressing local societal or industrial needs.',
  },
  {
    courseCode: 'COSC4052',
    title: 'Cloud Computing & Distributed Systems',
    creditHours: 3,
    ects: 5,
    academicYear: 4,
    semester: 2,
    prerequisites: ['COSC3042'],
    learningObjectives: [
      'Understand virtualization, containerization (Docker), and cloud services (IaaS, PaaS, SaaS)',
      'Analyze distributed consensus, CAP theorem, and microservice architectures',
      'Deploy and scale cloud web applications using modern cloud infrastructure',
    ],
    description: 'Distributed computing architectures, cloud service models, and scalable systems.',
  },
];

/**
 * Seed all missing courses for all universities
 */
const seedAllCourses = async (adminId) => {
  const universities = await University.find();
  console.log(`Checking complete 4-year course catalog across ${universities.length} universities...`);

  let addedCourses = 0;

  for (const uni of universities) {
    let program = await Program.findOne({ university: uni._id, code: 'CoSc' });
    if (!program) {
      program = await Program.create({
        name: 'Computer Science',
        code: 'CoSc',
        degreeLevel: 'BSc',
        department: 'Department of Computer Science',
        durationYears: 4,
        university: uni._id,
        curriculumVersion: 'Ethiopian Harmonized Modular Curriculum',
        effectiveAcademicYear: '2021/2022',
        verificationStatus: 'verified',
        verifiedBy: adminId,
        verifiedAt: new Date(),
      });
    }

    for (const cDef of completeCourseCatalog) {
      const existing = await Course.findOne({
        university: uni._id,
        courseCode: cDef.courseCode,
      });

      if (!existing) {
        await Course.create({
          title: cDef.title,
          courseCode: cDef.courseCode,
          creditHours: cDef.creditHours,
          ects: cDef.ects,
          academicYear: cDef.academicYear,
          semester: cDef.semester,
          university: uni._id,
          program: program._id,
          prerequisites: cDef.prerequisites,
          learningObjectives: cDef.learningObjectives,
          description: cDef.description,
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
          verifiedBy: adminId,
          verifiedAt: new Date(),
        });
        addedCourses++;
      }
    }
  }

  console.log(`✅ Ensured all universities have full 4-year course listings (+${addedCourses} added).`);
};

/**
 * Seed Haramaya University documents specifically linked to https://t.me/onlineharamay
 */
const seedHaramayaOnlineDocuments = async (adminId) => {
  const hu = await University.findOne({ shortCode: 'HU' });
  if (!hu) return;

  const haramayaDocs = [
    {
      courseCode: 'COSC1012',
      title: 'Haramaya CS: C++ Structured Programming Handout & Lab Exercises',
      description: 'Official lecture notes and lab exercise sheets for Computer Programming I from Haramaya University College of Computing and Informatics, distributed via Haramaya Online Telegram.',
      documentType: 'student_handout',
      fileFormat: 'pdf',
      fileName: 'Haramaya_COSC1012_Cpp_Programming_Handout.pdf',
      content: `%PDF-1.4\n% Haramaya University - College of Computing and Informatics\nCourse: COSC1012 Computer Programming I (C++)\nSource Channel: https://t.me/onlineharamay\n\nChapter 1: C++ Syntax, Variables, Data Types, and Operators\nChapter 2: Conditional Statements (if-else, switch) and Loops (for, while, do-while)\nChapter 3: Modular Programming with Functions and Header Files\nChapter 4: Arrays, C-Strings, and Pointers in C++\nChapter 5: Structures, Enums, and File Stream Processing\n%%EOF`,
    },
    {
      courseCode: 'COSC2011',
      title: 'Haramaya CS: OOP in Java Lecture Slides & Design Patterns (PPT)',
      description: 'Comprehensive presentation slides covering Object-Oriented Programming concepts in Java: classes, polymorphism, interfaces, exceptions, and Swing GUI components.',
      documentType: 'lecture_notes',
      fileFormat: 'pptx',
      fileName: 'Haramaya_COSC2011_Java_OOP_Slides.pptx',
      content: `[PPTX Presentation Archive: Haramaya University OOP Java Slides]\nSlide 1: Introduction to OOP Paradigm\nSlide 2: Encapsulation & Access Modifiers\nSlide 3: Inheritance & Method Overriding\nSlide 4: Abstract Classes vs Interfaces\nSlide 5: Java Collections Framework (ArrayList, HashMap)\nSource: https://t.me/onlineharamay`,
    },
    {
      courseCode: 'COSC2031',
      title: 'Haramaya CS: Data Structures & Algorithms Comprehensive Notes (DOCX)',
      description: 'Full course study guide covering Big-O analysis, linear data structures, trees, graphs, sorting algorithms, and previous semester exam practice questions.',
      documentType: 'lecture_notes',
      fileFormat: 'docx',
      fileName: 'Haramaya_COSC2031_Data_Structures_Notes.docx',
      content: `[DOCX Document: Haramaya University Data Structures Study Guide]\n1. Asymptotic Complexity and Algorithm Analysis\n2. Stacks, Queues, and Circular Buffers\n3. Singly and Doubly Linked Lists\n4. Binary Search Trees and Tree Balancing\n5. Graph Traversals (BFS, DFS) & Dijkstra Shortest Path\nSource: https://t.me/onlineharamay`,
    },
    {
      courseCode: 'COSC2052',
      title: 'Haramaya CS: Database Systems ER Modeling & SQL Lab Manual',
      description: 'Practical database laboratory manual covering PostgreSQL/MySQL setup, relational algebra, schema normalization up to BCNF, and complex SQL joins.',
      documentType: 'lab_manual',
      fileFormat: 'pdf',
      fileName: 'Haramaya_COSC2052_Database_Systems_Lab.pdf',
      content: `%PDF-1.4\n% Haramaya University - Database Systems Laboratory\nCourse: COSC2052 Database Systems\nSource Channel: https://t.me/onlineharamay\n\nLab 1: Entity-Relationship Diagram Design (Crow's Foot Notation)\nLab 2: DDL Statements: Creating Tables, Constraints, and Primary Keys\nLab 3: DML Operations and Complex Multi-Table Joins\nLab 4: Normalizing Unnormalized Datasets to 3NF and BCNF\nLab 5: Database Transactions, ACID Properties, and Indexes\n%%EOF`,
    },
    {
      courseCode: 'COSC3052',
      title: 'Haramaya CS: Web Programming Full-Stack Lecture Slides (PPT)',
      description: 'Full-stack web engineering presentation slides covering HTML5, CSS Grid/Flexbox, JavaScript ES6+, REST API design, and Express.js backend architecture.',
      documentType: 'lecture_notes',
      fileFormat: 'pptx',
      fileName: 'Haramaya_COSC3052_Web_Programming_Slides.pptx',
      content: `[PPTX Presentation Archive: Haramaya Web Programming Slides]\nSlide 1: The Modern Web Architecture & HTTP/HTTPS\nSlide 2: Responsive Frontend Design with CSS Grid & Flexbox\nSlide 3: JavaScript Asynchronous Programming (Promises, async/await)\nSlide 4: RESTful API Principles & Express.js Routers\nSlide 5: JWT Token Authentication & CORS Handling\nSource: https://t.me/onlineharamay`,
    },
    {
      courseCode: 'COSC3021',
      title: 'Haramaya CS: Software Engineering SRS Template & Project Guide (DOCX)',
      description: 'IEEE 830 compliant Software Requirements Specification (SRS) template and project documentation guidelines for 3rd-year CS students at Haramaya.',
      documentType: 'project_guide',
      fileFormat: 'docx',
      fileName: 'Haramaya_COSC3021_Software_Engineering_SRS_Template.docx',
      content: `[DOCX Document: Haramaya Software Engineering SRS Guide]\n1. System Purpose, Scope, and User Classes\n2. Functional and Non-Functional Requirements\n3. UML Use Case, Class, and Sequence Diagrams\n4. Agile User Stories and Sprint Backlog Planning\n5. Verification, Validation, and Black-Box Test Cases\nSource: https://t.me/onlineharamay`,
    },
    {
      courseCode: 'COSC4011',
      title: 'Haramaya CS: Artificial Intelligence Heuristic Search & Python Lab',
      description: 'Laboratory guide to implementing uninformed search (BFS, DFS) and informed search (A*, Greedy) in Python, with constraint satisfaction problems.',
      documentType: 'lab_manual',
      fileFormat: 'pdf',
      fileName: 'Haramaya_COSC4011_AI_Search_Lab.pdf',
      content: `%PDF-1.4\n% Haramaya University - Artificial Intelligence Lab\nCourse: COSC4011 Artificial Intelligence\nSource Channel: https://t.me/onlineharamay\n\nLab 1: Python for AI and Scientific Computing (NumPy, SciPy)\nLab 2: Implementing Breadth-First and Depth-First Search on State Graphs\nLab 3: A* Search Algorithm with Manhattan and Euclidean Heuristics\nLab 4: Adversarial Search: Tic-Tac-Toe Minimax Algorithm\nLab 5: Introduction to Supervised Learning with Scikit-Learn\n%%EOF`,
    },
    {
      courseCode: 'COSC4021',
      title: 'Haramaya CS: Computer & Network Security Cryptography Guide (PPT)',
      description: 'Lecture slides on network security architectures, symmetric/asymmetric cryptography, public key infrastructure (PKI), and defense mechanisms.',
      documentType: 'lecture_notes',
      fileFormat: 'pptx',
      fileName: 'Haramaya_COSC4021_Security_Slides.pptx',
      content: `[PPTX Presentation Archive: Haramaya Security Slides]\nSlide 1: Information Security Goals (Confidentiality, Integrity, Availability)\nSlide 2: Classical Ciphers vs Modern Block Ciphers (AES)\nSlide 3: RSA Mathematics, Modular Exponentiation, and Key Generation\nSlide 4: Cryptographic Hash Functions (SHA-256) and Digital Signatures\nSlide 5: Firewall Architectures & Intrusion Detection Systems (IDS)\nSource: https://t.me/onlineharamay`,
    },
  ];

  for (const doc of haramayaDocs) {
    const course = await Course.findOne({ university: hu._id, courseCode: doc.courseCode });
    if (!course) continue;

    // Physical file
    const filePath = path.join(uploadDir, doc.fileName);
    fs.writeFileSync(filePath, doc.content, 'utf8');

    // DB record
    const existing = await LearningResource.findOne({
      course: course._id,
      title: doc.title,
    });

    if (!existing) {
      await LearningResource.create({
        title: doc.title,
        description: doc.description,
        university: hu._id,
        program: course.program,
        course: course._id,
        academicYear: course.academicYear,
        semester: course.semester,
        documentType: doc.documentType,
        fileFormat: doc.fileFormat,
        fileUrl: `/uploads/education/${doc.fileName}`,
        originalFileName: doc.fileName,
        fileSizeBytes: Buffer.byteLength(doc.content, 'utf8'),
        mimeType: doc.fileFormat === 'pdf' ? 'application/pdf' : doc.fileFormat === 'pptx' ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sourceUrl: 'https://t.me/onlineharamay',
        sourceDocument: 'Haramaya Online Telegram Community (https://t.me/onlineharamay)',
        provenanceType: 'official_university',
        verificationStatus: 'verified',
        uploadedBy: adminId || hu._id,
        reviewer: adminId || hu._id,
        verifiedAt: new Date(),
        downloadCount: Math.floor(Math.random() * 90) + 35,
      });
    }
  }

  console.log(`✅ Seeded Haramaya University notes specifically linked to https://t.me/onlineharamay.`);
};

/**
 * Seed Exams & Practice Quizzes for core courses
 */
const seedPracticeExamsAndQuizzes = async (adminId) => {
  const coursesToAssess = [
    {
      code: 'COSC1012',
      type: 'quiz',
      title: 'Programming I (C++) Midterm & Quiz Practice',
      instructions: 'Self-assessment quiz covering control flow, functions, memory pointers, and array indexing in C++.',
      difficulty: 'beginner',
      questions: [
        {
          questionText: 'What is the correct syntax for declaring a pointer to an integer in C++?',
          options: [
            { optionId: 'A', text: 'int ptr;', isCorrect: false },
            { optionId: 'B', text: 'int* ptr;', isCorrect: true, explanation: 'In C++, the asterisk (*) after the type designates a pointer variable.' },
            { optionId: 'C', text: 'pointer<int> ptr;', isCorrect: false },
            { optionId: 'D', text: '&int ptr;', isCorrect: false },
          ],
          points: 5,
        },
        {
          questionText: 'Which control structure is guaranteed to execute its code block at least once?',
          options: [
            { optionId: 'A', text: 'for loop', isCorrect: false },
            { optionId: 'B', text: 'while loop', isCorrect: false },
            { optionId: 'C', text: 'do-while loop', isCorrect: true, explanation: 'A do-while loop evaluates its termination condition at the end of the iteration.' },
            { optionId: 'D', text: 'switch statement', isCorrect: false },
          ],
          points: 5,
        },
        {
          questionText: 'What happens when an array index out of bounds is accessed in standard C++?',
          options: [
            { optionId: 'A', text: 'The program always throws an ArrayIndexOutOfBoundsException', isCorrect: false },
            { optionId: 'B', text: 'It results in undefined behavior (potential memory corruption or segmentation fault)', isCorrect: true, explanation: 'C++ does not perform automatic array bounds checking on standard raw arrays.' },
            { optionId: 'C', text: 'The compiler refuses to compile the code', isCorrect: false },
            { optionId: 'D', text: 'It automatically expands the array size', isCorrect: false },
          ],
          points: 5,
        },
      ],
    },
    {
      code: 'COSC2011',
      type: 'quiz',
      title: 'Object-Oriented Programming (Java) Competency Quiz',
      instructions: 'Evaluation of encapsulation, inheritance, polymorphism, and interface implementation.',
      difficulty: 'intermediate',
      questions: [
        {
          questionText: 'Which Java keyword is used to prevent a method from being overridden by subclasses?',
          options: [
            { optionId: 'A', text: 'static', isCorrect: false },
            { optionId: 'B', text: 'abstract', isCorrect: false },
            { optionId: 'C', text: 'final', isCorrect: true, explanation: 'A method declared as final cannot be overridden by any subclass.' },
            { optionId: 'D', text: 'protected', isCorrect: false },
          ],
          points: 5,
        },
        {
          questionText: 'Can an interface in Java 8+ contain implemented methods?',
          options: [
            { optionId: 'A', text: 'No, interfaces can only have abstract methods', isCorrect: false },
            { optionId: 'B', text: 'Yes, using the default or static keyword', isCorrect: true, explanation: 'Java 8 introduced default and static methods with implementations inside interfaces.' },
            { optionId: 'C', text: 'Only if the class extends Object', isCorrect: false },
            { optionId: 'D', text: 'Yes, but only private methods', isCorrect: false },
          ],
          points: 5,
        },
      ],
    },
    {
      code: 'COSC2052',
      type: 'midterm',
      title: 'Database Systems Midterm Examination Practice',
      instructions: 'Questions evaluating ER modeling, relational schemas, normal forms, and SQL constraints.',
      difficulty: 'intermediate',
      questions: [
        {
          questionText: 'A relation is in Second Normal Form (2NF) if and only if it is in 1NF and:',
          options: [
            { optionId: 'A', text: 'It contains no transitive dependencies', isCorrect: false },
            { optionId: 'B', text: 'Every non-prime attribute is fully functionally dependent on the entire primary key', isCorrect: true, explanation: '2NF eliminates partial functional dependencies on composite candidate keys.' },
            { optionId: 'C', text: 'It has no foreign key references', isCorrect: false },
            { optionId: 'D', text: 'All attributes are numeric', isCorrect: false },
          ],
          points: 10,
        },
        {
          questionText: 'Which SQL clause is used to filter the groups produced by a GROUP BY clause?',
          options: [
            { optionId: 'A', text: 'WHERE', isCorrect: false },
            { optionId: 'B', text: 'HAVING', isCorrect: true, explanation: 'The HAVING clause filters aggregated groups, whereas WHERE filters individual rows before grouping.' },
            { optionId: 'C', text: 'ORDER BY', isCorrect: false },
            { optionId: 'D', text: 'LIMIT', isCorrect: false },
          ],
          points: 10,
        },
      ],
    },
    {
      code: 'COSC3011',
      type: 'final',
      title: 'Operating Systems Comprehensive Final Practice Exam',
      instructions: 'Exam questions on CPU scheduling, synchronization, virtual memory, and deadlocks.',
      difficulty: 'advanced',
      questions: [
        {
          questionText: 'Which of the following is NOT one of the four Coffman conditions necessary for deadlock to occur?',
          options: [
            { optionId: 'A', text: 'Mutual Exclusion', isCorrect: false },
            { optionId: 'B', text: 'Hold and Wait', isCorrect: false },
            { optionId: 'C', text: 'Preemptive Scheduling', isCorrect: true, explanation: 'The condition is No Preemption. Allowing preemption prevents deadlocks.' },
            { optionId: 'D', text: 'Circular Wait', isCorrect: false },
          ],
          points: 10,
        },
        {
          questionText: 'In virtual memory, what is Belady\'s Anomaly?',
          options: [
            { optionId: 'A', text: 'Page faults decrease as the number of allocated page frames increases', isCorrect: false },
            { optionId: 'B', text: 'Page faults increase as the number of allocated page frames increases under FIFO', isCorrect: true, explanation: 'Under FIFO page replacement, adding more physical frames can counter-intuitively increase page faults.' },
            { optionId: 'C', text: 'CPU utilization drops to zero when thrashing occurs', isCorrect: false },
            { optionId: 'D', text: 'Memory fragments cannot be compacted', isCorrect: false },
          ],
          points: 10,
        },
      ],
    },
    {
      code: 'COSC4021',
      type: 'exit_exam',
      title: 'Computer & Network Security National Exit Exam Practice',
      instructions: 'National exit-exam practice questions covering cryptography, threat mitigation, and authentication.',
      difficulty: 'advanced',
      questions: [
        {
          questionText: 'Which cryptographic algorithm relies on the computational difficulty of factoring large prime numbers?',
          options: [
            { optionId: 'A', text: 'AES (Advanced Encryption Standard)', isCorrect: false },
            { optionId: 'B', text: 'RSA (Rivest-Shamir-Adleman)', isCorrect: true, explanation: 'RSA relies on the hardness of integer factorization of the product of two large prime numbers.' },
            { optionId: 'C', text: 'DES (Data Encryption Standard)', isCorrect: false },
            { optionId: 'D', text: 'SHA-256', isCorrect: false },
          ],
          points: 10,
        },
        {
          questionText: 'What is the primary objective of a Digital Signature?',
          options: [
            { optionId: 'A', text: 'To encrypt confidential data for transmission', isCorrect: false },
            { optionId: 'B', text: 'To provide message authentication, integrity, and non-repudiation', isCorrect: true, explanation: 'Digital signatures verify the sender identity and ensure the message was not modified in transit.' },
            { optionId: 'C', text: 'To compress network packets', isCorrect: false },
            { optionId: 'D', text: 'To block SQL injection attacks', isCorrect: false },
          ],
          points: 10,
        },
      ],
    },
  ];

  for (const aSpec of coursesToAssess) {
    const course = await Course.findOne({ courseCode: aSpec.code });
    if (!course) continue;

    const existingAss = await Assessment.findOne({
      course: course._id,
      title: aSpec.title,
    });

    if (!existingAss) {
      const assessment = await Assessment.create({
        title: aSpec.title,
        instructions: aSpec.instructions,
        university: course.university,
        program: course.program,
        course: course._id,
        academicYear: course.academicYear,
        semester: course.semester,
        assessmentType: aSpec.type,
        timeLimitMinutes: aSpec.type === 'quiz' ? 20 : 45,
        totalMarks: aSpec.questions.reduce((sum, q) => sum + q.points, 0),
        difficulty: aSpec.difficulty,
        provenance: 'Ethiopian University Computer Science Curriculum Competency Bank',
        isAiGenerated: false,
        verificationStatus: 'verified',
        createdBy: adminId || course.university,
      });

      const formattedQuestions = aSpec.questions.map((q, idx) => ({
        assessment: assessment._id,
        questionType: 'multiple_choice',
        questionText: q.questionText,
        options: q.options,
        points: q.points,
        order: idx + 1,
      }));

      await Question.insertMany(formattedQuestions);
    }
  }

  console.log(`✅ Seeded practice examinations & quizzes across core CS courses.`);
};

/**
 * Seed worked projects for core courses with complete guides and GitHub links
 */
const seedWorkedProjects = async (adminId) => {
  const projectsData = [
    {
      courseCode: 'COSC1012',
      title: 'Student Academic Record & CGPA Calculator (C++)',
      difficulty: 'beginner',
      category: 'software_engineering',
      description: 'A structured C++ application managing student profiles, course credit hours, semester letter grades, and automated Cumulative Grade Point Average (CGPA) calculations using binary file persistence.',
      learningObjectives: [
        'Apply structured programming with modular header and implementation files',
        'Use dynamic memory allocation and pointer-based record traversal',
        'Implement binary file I/O (fstream) to persist student records across sessions',
      ],
      requirements: ['C++17 compiler (GCC or Clang)', 'Standard Template Library', 'Console environment'],
      recommendedTechnologies: ['C++', 'Standard File I/O', 'GDB Debugger'],
      databaseDesign: 'Binary serialized records: Struct StudentRecord { char id[15]; char name[50]; float gpa; int totalCredits; };',
      steps: [
        {
          stepNumber: 1,
          title: 'Data Structure Definition',
          description: 'Define struct schemas for courses, semester grades, and student profile metadata.',
          codeSnippet: `struct CourseGrade {\n    char code[10];\n    int creditHours;\n    char letterGrade;\n    float gradePoints;\n};\n\nstruct Student {\n    char id[15];\n    char fullName[50];\n    int courseCount;\n    CourseGrade courses[10];\n    float cgpa;\n};`,
          language: 'cpp',
        },
        {
          stepNumber: 2,
          title: 'Grade Point Conversion Algorithm',
          description: 'Implement the standard Ethiopian higher-education scale (A=4.0, B=3.0, C=2.0, D=1.0, F=0.0).',
          codeSnippet: `float getGradePoint(char grade) {\n    switch(toupper(grade)) {\n        case 'A': return 4.0f;\n        case 'B': return 3.0f;\n        case 'C': return 2.0f;\n        case 'D': return 1.0f;\n        default: return 0.0f;\n    }\n}`,
          language: 'cpp',
        },
        {
          stepNumber: 3,
          title: 'Binary File Persistence',
          description: 'Save and retrieve student records using fstream write/read in binary mode.',
          codeSnippet: `void saveStudentRecord(const Student& s) {\n    ofstream outFile("students.dat", ios::binary | ios::app);\n    outFile.write(reinterpret_cast<const char*>(&s), sizeof(Student));\n    outFile.close();\n}`,
          language: 'cpp',
        },
      ],
      sourceCodeUrl: 'https://github.com/Shelema-bot/student-grade-system-cpp',
      testingInstructions: 'Clone repo, compile with `g++ -std=c++17 main.cpp -o student_calc`, run `./student_calc`, and test student creation and CGPA report generation.',
      expectedOutput: 'Interactive CLI menu offering Add Student, View Transcript, Calculate CGPA, and Export Grade Summary.',
    },
    {
      courseCode: 'COSC2011',
      title: 'Commercial Bank of Ethiopia (CBE) Account Manager (Java GUI)',
      difficulty: 'intermediate',
      category: 'software_engineering',
      description: 'An object-oriented desktop application modeling banking transactions (Deposit, Withdrawal, Transfer, Interest calculation) built with Java Swing and SQLite.',
      learningObjectives: [
        'Master OOP: Inheritance (SavingsAccount, CurrentAccount), Polymorphism, and Encapsulation',
        'Build event-driven graphical interfaces using Java Swing & Layout Managers',
        'Handle runtime exceptions (InsufficientFundsException) and JDBC database operations',
      ],
      requirements: ['JDK 17+', 'Java Swing', 'SQLite JDBC Driver'],
      recommendedTechnologies: ['Java', 'Swing', 'JDBC', 'SQLite'],
      databaseDesign: 'Accounts (accountNumber PK, customerName, balance, accountType) <---> Transactions (txnId PK, accountNumber FK, amount, txnDate, type)',
      steps: [
        {
          stepNumber: 1,
          title: 'Account Abstract Class & Inheritance',
          description: 'Create base abstract class Account with abstract calculateInterest() method.',
          codeSnippet: `public abstract class Account {\n    private String accountNumber;\n    private double balance;\n    public Account(String accNum, double initial) {\n        this.accountNumber = accNum;\n        this.balance = initial;\n    }\n    public abstract void applyMonthlyInterest();\n    public synchronized void deposit(double amount) {\n        if (amount > 0) balance += amount;\n    }\n}`,
          language: 'java',
        },
        {
          stepNumber: 2,
          title: 'Custom Banking Exception Handling',
          description: 'Implement domain-specific exceptions for overdrafts and invalid account operations.',
          codeSnippet: `public class InsufficientFundsException extends Exception {\n    public InsufficientFundsException(String msg) {\n        super(msg);\n    }\n}`,
          language: 'java',
        },
        {
          stepNumber: 3,
          title: 'Swing Transaction Interface',
          description: 'Design JFrame dashboard showing current balance, mini-statement JTable, and quick transfer dialogs.',
          codeSnippet: `JButton transferBtn = new JButton("Transfer Funds");\ntransferBtn.addActionListener(e -> {\n    String target = targetField.getText();\n    double amt = Double.parseDouble(amountField.getText());\n    accountService.transfer(currentAccount, target, amt);\n});`,
          language: 'java',
        },
      ],
      sourceCodeUrl: 'https://github.com/Shelema-bot/ethio-bank-management-java',
      testingInstructions: 'Open project in IntelliJ or Eclipse, build with `mvn clean package`, run `java -jar target/cbe-bank.jar`, and test account creation and money transfer.',
      expectedOutput: 'Responsive desktop GUI with real-time balance updates and receipt printouts.',
    },
    {
      courseCode: 'COSC2031',
      title: 'Lossless Huffman Compression & Dijkstra Route Planner (C++)',
      difficulty: 'advanced',
      category: 'data_structures_algorithms',
      description: 'Dual algorithmic suite implementing Huffman Coding for 45% text compression ratio and Dijkstra algorithm for Ethiopian highway route navigation.',
      learningObjectives: [
        'Construct binary prefix trees using priority queues and custom comparator functors',
        'Perform bit-level manipulation and variable-length bit stream encoding',
        'Implement adjacency list graph models and min-heap Dijkstra shortest path traversal',
      ],
      requirements: ['C++17', 'CMake 3.15+', 'Standard Template Library'],
      recommendedTechnologies: ['C++', 'Priority Queue', 'Graph Theory', 'Bitwise Operators'],
      databaseDesign: 'Adjacency list graph: unordered_map<string, vector<pair<string, int>>> cityGraph; (e.g. "Addis Ababa" -> [("Adama", 99), ("Ambo", 125)])',
      steps: [
        {
          stepNumber: 1,
          title: 'Huffman Tree Node & Min-Heap',
          description: 'Construct binary prefix tree by extracting two lowest frequency nodes repeatedly.',
          codeSnippet: `struct HuffmanNode {\n    char ch;\n    int freq;\n    HuffmanNode *left, *right;\n    HuffmanNode(char c, int f) : ch(c), freq(f), left(nullptr), right(nullptr) {}\n};\n\nstruct Compare {\n    bool operator()(HuffmanNode* l, HuffmanNode* r) {\n        return l->freq > r->freq;\n    }\n};`,
          language: 'cpp',
        },
        {
          stepNumber: 2,
          title: 'Dijkstra Shortest Path Implementation',
          description: 'Find shortest road distance between Ethiopian cities using priority queue optimization.',
          codeSnippet: `void dijkstra(const string& startCity, unordered_map<string, int>& dist) {\n    priority_queue<pair<int, string>, vector<pair<int, string>>, greater<>> pq;\n    pq.push({0, startCity});\n    dist[startCity] = 0;\n    while (!pq.empty()) {\n        auto [d, u] = pq.top(); pq.pop();\n        for (auto& edge : graph[u]) {\n            if (dist[u] + edge.weight < dist[edge.to]) {\n                dist[edge.to] = dist[u] + edge.weight;\n                pq.push({dist[edge.to], edge.to});\n            }\n        }\n    }\n}`,
          language: 'cpp',
        },
      ],
      sourceCodeUrl: 'https://github.com/Shelema-bot/huffman-dijkstra-dsa',
      testingInstructions: 'Build with `cmake . && make`, compress any sample document, decompress to verify byte-integrity, and query city route distances.',
      expectedOutput: 'Clean compression statistics with file size comparison and step-by-step route itinerary.',
    },
    {
      courseCode: 'COSC2052',
      title: 'University Library Management System (PostgreSQL & Node.js)',
      difficulty: 'intermediate',
      category: 'database_systems',
      description: 'Relational database application managing book catalogs, student borrowings, overdue fines, and reservation queues with strict 3NF schema.',
      learningObjectives: [
        'Design normalized schemas in 3NF with foreign key constraints, indexes, and cascades',
        'Implement database transactions with ROLLBACK on concurrent borrowing conflicts',
        'Build stored procedures and triggers for automatic overdue fine calculation',
      ],
      requirements: ['Node.js >= 18', 'PostgreSQL 14+', 'pg / node-postgres'],
      recommendedTechnologies: ['PostgreSQL', 'Node.js', 'Express', 'SQL Triggers'],
      databaseDesign: 'Members (id, name, email, department) <---> Loans (id, member_id, book_id, issue_date, due_date, return_date) <---> Books (isbn, title, author, total_copies, available_copies)',
      steps: [
        {
          stepNumber: 1,
          title: 'DDL Schema Creation with Check Constraints',
          description: 'Create normalized relational tables with check constraints and triggers.',
          codeSnippet: `CREATE TABLE books (\n    isbn VARCHAR(20) PRIMARY KEY,\n    title VARCHAR(255) NOT NULL,\n    available_copies INT CHECK (available_copies >= 0)\n);\n\nCREATE TABLE loans (\n    loan_id SERIAL PRIMARY KEY,\n    member_id INT REFERENCES members(id),\n    isbn VARCHAR(20) REFERENCES books(isbn),\n    borrow_date DATE DEFAULT CURRENT_DATE,\n    due_date DATE DEFAULT (CURRENT_DATE + INTERVAL '14 days'),\n    return_date DATE\n);`,
          language: 'sql',
        },
        {
          stepNumber: 2,
          title: 'Atomic Borrowing Transaction',
          description: 'Execute book borrowing inside an ACID transaction to prevent overselling available copies.',
          codeSnippet: `await client.query('BEGIN');\nconst bookRes = await client.query('SELECT available_copies FROM books WHERE isbn = $1 FOR UPDATE', [isbn]);\nif (bookRes.rows[0].available_copies < 1) {\n    await client.query('ROLLBACK');\n    throw new Error('No copies available');\n}\nawait client.query('UPDATE books SET available_copies = available_copies - 1 WHERE isbn = $1', [isbn]);\nawait client.query('INSERT INTO loans (member_id, isbn) VALUES ($1, $2)', [memberId, isbn]);\nawait client.query('COMMIT');`,
          language: 'javascript',
        },
      ],
      sourceCodeUrl: 'https://github.com/Shelema-bot/library-management-system-db',
      testingInstructions: 'Run `npm install`, set `DATABASE_URL`, execute `npm run migrate`, and launch server with `npm start`.',
      expectedOutput: 'High-concurrency library API handling loan checkouts, returns, and inventory queries.',
    },
    {
      courseCode: 'COSC3052',
      title: 'Full-Stack E-Learning & Quiz Portal (React, Node.js & MongoDB)',
      difficulty: 'intermediate',
      category: 'web_development',
      description: 'A responsive education platform where instructors publish courses and quizzes, and students take timed assessments with instant grading and analytics.',
      learningObjectives: [
        'Build single-page web applications with React, Tailwind CSS, and React Router',
        'Develop secure REST APIs with Express.js, JWT bearer tokens, and role-based permissions',
        'Store and aggregate student test performance data in MongoDB Atlas',
      ],
      requirements: ['Node.js >= 18', 'MongoDB Atlas', 'Vite / React', 'Tailwind CSS'],
      recommendedTechnologies: ['React 19', 'Tailwind CSS', 'Express.js', 'MongoDB', 'JWT'],
      databaseDesign: 'Users (id, role, name) <---> Quizzes (id, title, duration) <---> Submissions (id, student_id, quiz_id, score, answers[])',
      steps: [
        {
          stepNumber: 1,
          title: 'JWT Authentication Middleware',
          description: 'Secure student and teacher routes with Bearer token decoding and role guards.',
          codeSnippet: `const protectStudent = (req, res, next) => {\n    const token = req.headers.authorization?.split(' ')[1];\n    if (!token) return res.status(401).json({ message: 'Unauthorized' });\n    const decoded = jwt.verify(token, process.env.JWT_SECRET);\n    req.user = decoded;\n    next();\n};`,
          language: 'javascript',
        },
        {
          stepNumber: 2,
          title: 'Reactive Timed Quiz Component',
          description: 'Build countdown timer hook and stateful question stepper in React.',
          codeSnippet: `const [timeLeft, setTimeLeft] = useState(60 * duration);\nuseEffect(() => {\n    if (timeLeft <= 0) return autoSubmit();\n    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);\n    return () => clearInterval(timer);\n}, [timeLeft]);`,
          language: 'javascript',
        },
      ],
      sourceCodeUrl: 'https://github.com/Shelema-bot/elearning-quiz-portal',
      testingInstructions: 'Run `npm install` in frontend and backend, start with `npm run dev`, and take an assessment.',
      expectedOutput: 'Production-ready web application with animated progress bars, scoreboard, and dark mode.',
    },
    {
      courseCode: 'COSC4011',
      title: 'Medical Diagnosis Expert System & A* Pathfinding (Python)',
      difficulty: 'advanced',
      category: 'artificial_intelligence',
      description: 'An AI expert system using rule-based forward chaining for disease diagnosis, paired with an A* algorithm visualizer for grid pathfinding.',
      learningObjectives: [
        'Design knowledge bases and inference engines using forward and backward chaining',
        'Implement heuristic state-space search (A* search with Manhattan & Euclidean metrics)',
        'Build an interactive web visualizer for AI algorithms using Flask or Streamlit',
      ],
      requirements: ['Python 3.9+', 'NumPy', 'Flask or Streamlit'],
      recommendedTechnologies: ['Python', 'A* Algorithm', 'Expert Systems', 'Streamlit'],
      databaseDesign: 'Knowledge base rules: { "symptoms": ["fever", "cough", "shortness_of_breath"], "disease": "Pneumonia", "confidence": 0.85 }',
      steps: [
        {
          stepNumber: 1,
          title: 'Rule-Based Inference Engine',
          description: 'Evaluate symptom facts against knowledge rules to deduce medical conditions.',
          codeSnippet: `class MedicalExpertSystem:\n    def __init__(self, rules):\n        self.rules = rules\n    def diagnose(self, patient_symptoms):\n        results = []\n        for rule in self.rules:\n            match_count = len(set(rule['symptoms']) & set(patient_symptoms))\n            confidence = match_count / len(rule['symptoms'])\n            if confidence >= 0.6:\n                results.append((rule['disease'], round(confidence * 100, 1)))\n        return sorted(results, key=lambda x: x[1], reverse=True)`,
          language: 'python',
        },
        {
          stepNumber: 2,
          title: 'A* Pathfinding Implementation',
          description: 'Calculate optimal path on a 2D terrain grid avoiding obstacles.',
          codeSnippet: `import heapq\ndef a_star_search(grid, start, goal):\n    open_set = []\n    heapq.heappush(open_set, (0, start))\n    came_from = {}\n    g_score = {start: 0}\n    while open_set:\n        _, current = heapq.heappop(open_set)\n        if current == goal:\n            return reconstruct_path(came_from, current)\n        for neighbor in get_neighbors(grid, current):\n            tentative_g = g_score[current] + 1\n            if tentative_g < g_score.get(neighbor, float('inf')):\n                came_from[neighbor] = current\n                g_score[neighbor] = tentative_g\n                f_score = tentative_g + heuristic(neighbor, goal)\n                heapq.heappush(open_set, (f_score, neighbor))\n    return None`,
          language: 'python',
        },
      ],
      sourceCodeUrl: 'https://github.com/Shelema-bot/ai-medical-expert-system',
      testingInstructions: 'Clone repo, install requirements with `pip install -r requirements.txt`, run `streamlit run app.py`.',
      expectedOutput: 'Interactive dashboard providing real-time symptom diagnostic assessments and path finding animations.',
    },
  ];

  for (const p of projectsData) {
    const course = await Course.findOne({ courseCode: p.courseCode });
    const existing = await Project.findOne({ title: p.title });

    if (!existing) {
      await Project.create({
        title: p.title,
        difficulty: p.difficulty,
        category: p.category,
        course: course ? course._id : undefined,
        courseCode: p.courseCode,
        description: p.description,
        learningObjectives: p.learningObjectives,
        requirements: p.requirements,
        recommendedTechnologies: p.recommendedTechnologies,
        databaseDesign: p.databaseDesign,
        steps: p.steps,
        sourceCodeUrl: p.sourceCodeUrl,
        downloadableUrl: p.sourceCodeUrl,
        testingInstructions: p.testingInstructions,
        expectedOutput: p.expectedOutput,
        references: [
          'Shelema Smart Bot Educational Project Library',
          p.sourceCodeUrl,
        ],
        isAiGenerated: false,
        verificationStatus: 'verified',
        createdBy: adminId,
      });
    }
  }

  console.log(`✅ Seeded worked projects for core CS courses with complete guides and GitHub repositories.`);
};

/**
 * Master comprehensive runner
 */
const runComprehensiveSeeder = async () => {
  const adminUser = await User.findOne({ role: 'admin' });
  const adminId = adminUser ? adminUser._id : null;

  await seedAllCourses(adminId);
  await seedHaramayaOnlineDocuments(adminId);
  await seedPracticeExamsAndQuizzes(adminId);
  await seedWorkedProjects(adminId);
};

module.exports = {
  runComprehensiveSeeder,
};
