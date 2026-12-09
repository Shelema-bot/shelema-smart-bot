const University = require('../models/education/University');
const Program = require('../models/education/Program');
const Course = require('../models/education/Course');
const ContentSource = require('../models/education/ContentSource');
const LearningResource = require('../models/education/LearningResource');
const Assessment = require('../models/education/Assessment');
const Question = require('../models/education/Question');
const Project = require('../models/education/Project');
const User = require('../models/User');
const { seedUniversityDocuments } = require('./generateUniversityDocuments');
const { seedFoundationalEducationData } = require('./foundationalEducationSeeds');

const seedEducationData = async () => {
  try {
    const universityCount = await University.countDocuments();
    if (universityCount === 0) {
      console.log('🌱 [Education Seeds] Initializing verified Ethiopian universities and Computer Science curricula...');

      // Find admin user for verification provenance
      const adminUser = await User.findOne({ role: 'admin' });
      const adminId = adminUser ? adminUser._id : null;

    // 1. Initial Verified Ethiopian Universities
    const universitiesData = [
      {
        name: 'Addis Ababa University',
        shortCode: 'AAU',
        officialWebsite: 'https://www.aau.edu.et',
        location: 'Addis Ababa',
        region: 'Addis Ababa',
        country: 'Ethiopia',
        verificationStatus: 'verified',
        sourceUrls: ['https://www.aau.edu.et/cncs/department-of-computer-science/'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'Pioneer higher learning institution in Ethiopia, hosting the Department of Computer Science under CNCS.',
      },
      {
        name: 'Addis Ababa Science and Technology University',
        shortCode: 'AASTU',
        officialWebsite: 'https://www.aastu.edu.et',
        location: 'Addis Ababa (Akaki-Kality)',
        region: 'Addis Ababa',
        country: 'Ethiopia',
        verificationStatus: 'verified',
        sourceUrls: ['https://www.aastu.edu.et'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'Leading science and technology focus university in Ethiopia specializing in engineering and computing.',
      },
      {
        name: 'Adama Science and Technology University',
        shortCode: 'ASTU',
        officialWebsite: 'https://www.astu.edu.et',
        location: 'Adama',
        region: 'Oromia',
        country: 'Ethiopia',
        verificationStatus: 'verified',
        sourceUrls: ['https://www.astu.edu.et'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'Center of excellence in applied sciences, technology, and computer systems.',
      },
      {
        name: 'Haramaya University',
        shortCode: 'HU',
        officialWebsite: 'https://www.haramaya.edu.et',
        location: 'Haramaya',
        region: 'Oromia',
        country: 'Ethiopia',
        verificationStatus: 'verified',
        sourceUrls: ['https://www.haramaya.edu.et/academics/college-of-computing-and-informatics/'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'Renowned public university hosting the College of Computing and Informatics.',
      },
      {
        name: 'University of Gondar',
        shortCode: 'UoG',
        officialWebsite: 'https://www.uog.edu.et',
        location: 'Gondar',
        region: 'Amhara',
        country: 'Ethiopia',
        verificationStatus: 'verified',
        sourceUrls: ['https://www.uog.edu.et'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'One of the oldest universities in Ethiopia with an active Faculty of Informatics.',
      },
      {
        name: 'Ambo University',
        shortCode: 'AMBO',
        officialWebsite: 'https://www.ambou.edu.et',
        location: 'Ambo',
        region: 'Oromia',
        country: 'Ethiopia',
        verificationStatus: 'verified',
        sourceUrls: ['https://www.ambou.edu.et'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'Comprehensive public university with strong engineering and computing faculties.',
      },
      {
        name: 'Werabe University',
        shortCode: 'WRU',
        officialWebsite: 'https://www.wru.edu.et',
        location: 'Werabe',
        region: 'Central Ethiopia',
        country: 'Ethiopia',
        verificationStatus: 'verified',
        sourceUrls: ['https://www.wru.edu.et'],
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'Modern emerging university offering undergraduate Computer Science education.',
      },
    ];

    const createdUniversities = await University.insertMany(universitiesData);
    console.log(`✅ [Education Seeds] Seeded ${createdUniversities.length} universities.`);

    // 2. Harmonized Computer Science Undergraduate Programs
    for (const uni of createdUniversities) {
      const program = await Program.create({
        name: 'Computer Science',
        code: 'CoSc',
        degreeLevel: 'BSc',
        department: 'Department of Computer Science',
        durationYears: 4,
        university: uni._id,
        curriculumVersion: 'Ethiopian Harmonized Modular Curriculum',
        effectiveAcademicYear: '2021/2022',
        verificationStatus: 'verified',
        sourceUrls: uni.sourceUrls,
        verifiedAt: new Date(),
        verifiedBy: adminId,
        description: 'Bachelor of Science in Computer Science covering software development, systems, algorithms, databases, AI, and networks.',
      });

      // 3. Official Core Computer Science Courses across 4 Academic Years
      const coursesData = [
        // Year 1
        {
          title: 'Computer Programming I (Fundamentals of Programming)',
          courseCode: 'CoSc1012',
          creditHours: 4,
          ects: 6,
          academicYear: 1,
          semester: 2,
          university: uni._id,
          program: program._id,
          prerequisites: ['Introduction to Computing'],
          learningObjectives: [
            'Understand structured programming concepts using C++/Java',
            'Master variables, data types, control structures, and loops',
            'Implement functions, arrays, pointers, and file operations',
          ],
          description: 'Introduction to algorithmic problem solving and structured programming techniques.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        // Year 2
        {
          title: 'Object-Oriented Programming (OOP)',
          courseCode: 'CoSc2011',
          creditHours: 4,
          ects: 6,
          academicYear: 2,
          semester: 1,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc1012'],
          learningObjectives: [
            'Master Object-Oriented paradigms: Abstraction, Encapsulation, Inheritance, Polymorphism',
            'Develop robust GUI and event-driven software in Java or C++',
            'Apply exception handling and object-oriented design principles',
          ],
          description: 'Principles and practice of object-oriented system development.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        {
          title: 'Data Structures and Algorithms',
          courseCode: 'CoSc2031',
          creditHours: 4,
          ects: 6,
          academicYear: 2,
          semester: 1,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc1012'],
          learningObjectives: [
            'Analyze time and space complexity with Big-O notation',
            'Implement linear data structures: Stacks, Queues, Linked Lists',
            'Implement non-linear structures: Trees, Heaps, and Graphs',
            'Apply sorting and graph traversal algorithms (BFS, DFS, Dijkstra)',
          ],
          description: 'Fundamental data structures, algorithmic design techniques, and complexity analysis.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        {
          title: 'Computer Organization and Architecture',
          courseCode: 'CoSc2042',
          creditHours: 3,
          ects: 5,
          academicYear: 2,
          semester: 2,
          university: uni._id,
          program: program._id,
          prerequisites: ['Digital Logic Design'],
          learningObjectives: [
            'Understand CPU architecture, registers, ALU, and instruction cycle',
            'Examine memory hierarchy, cache organization, and virtual memory',
            'Study pipelining, RISC vs CISC, and I/O organization',
          ],
          description: 'Hardware architecture, assembly fundamentals, memory systems, and processor organization.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        {
          title: 'Database Systems',
          courseCode: 'CoSc2052',
          creditHours: 4,
          ects: 6,
          academicYear: 2,
          semester: 2,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc2031'],
          learningObjectives: [
            'Design relational databases using ER diagrams and normalization (1NF, 2NF, 3NF, BCNF)',
            'Master SQL: DDL, DML, joins, subqueries, and views',
            'Understand transactions, ACID properties, and concurrency control',
          ],
          description: 'Relational database concepts, normalization, query processing, and transactional integrity.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        // Year 3
        {
          title: 'Operating Systems',
          courseCode: 'CoSc3011',
          creditHours: 4,
          ects: 6,
          academicYear: 3,
          semester: 1,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc2042'],
          learningObjectives: [
            'Understand process management, threads, and inter-process communication',
            'Implement CPU scheduling algorithms (FCFS, SJF, Round Robin)',
            'Analyze deadlocks, memory management, paging, and file systems',
          ],
          description: 'Concepts and internal mechanisms of modern computer operating systems.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        {
          title: 'Software Engineering',
          courseCode: 'CoSc3021',
          creditHours: 3,
          ects: 5,
          academicYear: 3,
          semester: 1,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc2011', 'CoSc2052'],
          learningObjectives: [
            'Apply SDLC models: Waterfall, Agile, and Scrum methodologies',
            'Perform requirements engineering, UML modeling, and architecture design',
            'Conduct software testing, verification, validation, and maintenance',
          ],
          description: 'Engineering principles, methodologies, and quality assurance for large-scale software systems.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        {
          title: 'Computer Networks and Data Communication',
          courseCode: 'CoSc3042',
          creditHours: 4,
          ects: 6,
          academicYear: 3,
          semester: 2,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc3011'],
          learningObjectives: [
            'Understand OSI 7-layer and TCP/IP protocol suites',
            'Analyze IP addressing, subnetting, CIDR, and routing protocols (OSPF, BGP)',
            'Examine transport layer protocols (TCP vs UDP) and socket programming',
          ],
          description: 'Network protocols, architectures, data transmission, and socket communications.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        {
          title: 'Web Programming & Internet Technologies',
          courseCode: 'CoSc3052',
          creditHours: 4,
          ects: 6,
          academicYear: 3,
          semester: 2,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc2052'],
          learningObjectives: [
            'Build responsive frontends using HTML5, CSS3, and JavaScript',
            'Develop server-side web APIs and connect to relational/document databases',
            'Implement client-server architectures, authentication, and web security',
          ],
          description: 'Full-stack web application development, HTTP protocols, and cloud client-server architectures.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        // Year 4
        {
          title: 'Artificial Intelligence',
          courseCode: 'CoSc4011',
          creditHours: 4,
          ects: 6,
          academicYear: 4,
          semester: 1,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc2031'],
          learningObjectives: [
            'Explore uninformed and heuristic search strategies (A*, minimax)',
            'Study knowledge representation, logic, and expert systems',
            'Understand machine learning fundamentals, neural networks, and NLP',
          ],
          description: 'Foundations of intelligent agents, search algorithms, knowledge engineering, and machine learning.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
        {
          title: 'Computer and Network Security',
          courseCode: 'CoSc4021',
          creditHours: 3,
          ects: 5,
          academicYear: 4,
          semester: 1,
          university: uni._id,
          program: program._id,
          prerequisites: ['CoSc3042'],
          learningObjectives: [
            'Understand symmetric and asymmetric cryptography (AES, RSA, ECC)',
            'Analyze authentication protocols, hashes, and digital signatures',
            'Study firewalls, intrusion detection, penetration testing, and ethical hacking',
          ],
          description: 'Security fundamentals, cryptographic protocols, threat modeling, and defense mechanisms.',
          verificationStatus: 'verified',
          sourceUrl: uni.officialWebsite,
        },
      ];

      await Course.insertMany(coursesData);
    }

    // 4. Create Content Provenance Records
    await ContentSource.create({
      title: 'Ethiopian Ministry of Education (MoE) Computer Science Harmonized Curriculum',
      issuingOrganization: 'Ministry of Education of Ethiopia',
      documentReference: 'MoE-HE-CS-2021',
      documentType: 'curriculum_handbook',
      sourceUrl: 'https://moe.gov.et',
      version: 'Modular 2021/2022',
      verificationStatus: 'verified',
      verifiedBy: adminId,
      verifiedAt: new Date(),
      notes: 'Harmonized 4-year undergraduate curriculum adopted by Ethiopian public universities for Computer Science.',
    });

    console.log('✅ [Education Seeds] Harmonized programs and courses seeded successfully for all universities.');
    }
  } catch (error) {
    console.error('❌ [Education Seeds Error]:', error.message);
  }

  try {
    const adminUser = await User.findOne({ role: 'admin' });
    const adminId = adminUser ? adminUser._id : null;

    // Seed Initial Resources if empty
    const resourceCount = await LearningResource.countDocuments();
    if (resourceCount === 0) {
      const dsaCourse = await Course.findOne({ courseCode: 'COSC2031' });
      const dbCourse = await Course.findOne({ courseCode: 'COSC2052' });
      const osCourse = await Course.findOne({ courseCode: 'COSC3011' });

      if (dsaCourse && adminId) {
        await LearningResource.create([
          {
            title: 'Data Structures: Binary Trees, Heaps & Graphs',
            description: 'Comprehensive lecture notes covering tree traversals (preorder, inorder, postorder), binary search trees, heapify, and Dijkstra shortest path algorithm.',
            university: dsaCourse.university,
            program: dsaCourse.program,
            course: dsaCourse._id,
            academicYear: 2,
            semester: 1,
            documentType: 'lecture_notes',
            fileFormat: 'pdf',
            fileUrl: 'https://www.aau.edu.et/cncs/department-of-computer-science/',
            originalFileName: 'DSA_Lecture_Notes_Trees_Graphs.pdf',
            provenanceType: 'official_university',
            verificationStatus: 'verified',
            uploadedBy: adminId,
            reviewer: adminId,
            verifiedAt: new Date(),
            downloadCount: 142,
          },
          {
            title: 'Relational Database Design & Normalization (1NF to BCNF)',
            description: 'Step-by-step practical guide to functional dependencies, anomaly elimination, and schema decomposition.',
            university: dbCourse.university,
            program: dbCourse.program,
            course: dbCourse._id,
            academicYear: 2,
            semester: 2,
            documentType: 'student_handout',
            fileFormat: 'pdf',
            fileUrl: 'https://www.aau.edu.et/cncs/department-of-computer-science/',
            originalFileName: 'Database_Normalization_Guide.pdf',
            provenanceType: 'official_university',
            verificationStatus: 'verified',
            uploadedBy: adminId,
            reviewer: adminId,
            verifiedAt: new Date(),
            downloadCount: 88,
          },
          {
            title: 'Operating Systems: Process Synchronization & Deadlocks',
            description: 'Classic synchronization problems (Dining Philosophers, Producer-Consumer), semaphores, mutex locks, and Banker algorithm.',
            university: osCourse.university,
            program: osCourse.program,
            course: osCourse._id,
            academicYear: 3,
            semester: 1,
            documentType: 'lecture_notes',
            fileFormat: 'pdf',
            fileUrl: 'https://www.aau.edu.et/cncs/department-of-computer-science/',
            originalFileName: 'OS_Process_Synchronization.pdf',
            provenanceType: 'official_university',
            verificationStatus: 'verified',
            uploadedBy: adminId,
            reviewer: adminId,
            verifiedAt: new Date(),
            downloadCount: 95,
          },
        ]);
        console.log('✅ [Education Seeds] Seeded initial verified learning resources.');
      }
    }

    // Seed Initial Assessments if empty
    const assessmentCount = await Assessment.countDocuments();
    if (assessmentCount === 0) {
      const dsaCourse = await Course.findOne({ courseCode: 'COSC2031' });
      if (dsaCourse && adminId) {
        const exitAssessment = await Assessment.create({
          title: 'Exit Exam Preparation: Data Structures & Algorithms',
          instructions: 'Timed mock practice test modeled after the Ethiopian National Computer Science Exit Exam competencies.',
          university: dsaCourse.university,
          program: dsaCourse.program,
          course: dsaCourse._id,
          academicYear: 2,
          semester: 1,
          assessmentType: 'exit_exam',
          timeLimitMinutes: 45,
          totalMarks: 30,
          difficulty: 'intermediate',
          provenance: 'Ethiopian National Exit Exam Competency Framework',
          isAiGenerated: false,
          verificationStatus: 'verified',
          createdBy: adminId,
        });

        await Question.insertMany([
          {
            assessment: exitAssessment._id,
            questionType: 'multiple_choice',
            questionText: 'Which data structure is primarily used to perform a Breadth-First Search (BFS) on a graph?',
            options: [
              { optionId: 'A', text: 'Stack', isCorrect: false },
              { optionId: 'B', text: 'Queue', isCorrect: true, explanation: 'BFS explores vertices level by level, requiring FIFO ordering provided by a Queue.' },
              { optionId: 'C', text: 'Binary Search Tree', isCorrect: false },
              { optionId: 'D', text: 'Priority Queue', isCorrect: false },
            ],
            points: 10,
            order: 1,
          },
          {
            assessment: exitAssessment._id,
            questionType: 'multiple_choice',
            questionText: 'What is the average time complexity of searching an element in a Hash Table with good hash function distribution?',
            options: [
              { optionId: 'A', text: 'O(1)', isCorrect: true, explanation: 'Under uniform hashing, direct addressing gives average O(1) constant time lookup.' },
              { optionId: 'B', text: 'O(log n)', isCorrect: false },
              { optionId: 'C', text: 'O(n)', isCorrect: false },
              { optionId: 'D', text: 'O(n log n)', isCorrect: false },
            ],
            points: 10,
            order: 2,
          },
          {
            assessment: exitAssessment._id,
            questionType: 'multiple_choice',
            questionText: 'Which sorting algorithm has a guaranteed worst-case time complexity of O(n log n) and is not in-place?',
            options: [
              { optionId: 'A', text: 'Quick Sort', isCorrect: false },
              { optionId: 'B', text: 'Merge Sort', isCorrect: true, explanation: 'Merge sort guarantees O(n log n) in all cases, but requires O(n) auxiliary memory for merging.' },
              { optionId: 'C', text: 'Heap Sort', isCorrect: false },
              { optionId: 'D', text: 'Bubble Sort', isCorrect: false },
            ],
            points: 10,
            order: 3,
          },
        ]);
        console.log('✅ [Education Seeds] Seeded initial exit exam practice assessment.');
      }
    }

    // Seed Initial Worked Projects if empty
    const projectCount = await Project.countDocuments();
    if (projectCount === 0 && adminId) {
      await Project.create([
        {
          title: 'Full-Stack Student Record Management System',
          difficulty: 'intermediate',
          category: 'web_development',
          description: 'A full-stack web application designed for departmental student registration, semester enrollment, and CGPA calculation with role-based access control.',
          learningObjectives: [
            'Design normalized MongoDB/PostgreSQL schemas',
            'Implement secure JWT authentication and password hashing',
            'Create reactive user interfaces with instant form validation',
          ],
          requirements: [
            'Node.js >= 18',
            'MongoDB or PostgreSQL database',
            'React / Vite frontend',
          ],
          recommendedTechnologies: ['Node.js', 'Express', 'React', 'Tailwind CSS', 'MongoDB'],
          databaseDesign: 'Student (1) <---> (N) Enrollments (N) <---> (1) Course',
          steps: [
            {
              stepNumber: 1,
              title: 'Backend Database Modeling',
              description: 'Create Mongoose models for Student, Course, and Grade with indexing.',
              codeSnippet: 'const studentSchema = new mongoose.Schema({ studentId: { type: String, unique: true }, name: String, department: String });',
              language: 'javascript',
            },
            {
              stepNumber: 2,
              title: 'JWT Authentication & Role Middleware',
              description: 'Protect academic record modification endpoints with JWT bearer verification.',
              codeSnippet: 'const verifyAdmin = (req, res, next) => { if (req.user.role !== "admin") return res.status(403).send("Forbidden"); next(); };',
              language: 'javascript',
            },
            {
              stepNumber: 3,
              title: 'CGPA & Grade Calculation Logic',
              description: 'Compute semester Grade Point Average (GPA) using Ethiopian higher-education scale (A=4, B=3, C=2, D=1, F=0).',
              codeSnippet: 'const points = { A: 4.0, B: 3.0, C: 2.0, D: 1.0, F: 0.0 }; const cgpa = totalGradePoints / totalCreditHours;',
              language: 'javascript',
            },
          ],
          sourceCodeUrl: 'https://github.com/Shelema-bot',
          testingInstructions: 'Run npm test in root to execute API contract assertions.',
          expectedOutput: 'Clean REST API delivering JSON responses with 200/201 status codes and responsive React interface.',
          isAiGenerated: false,
          verificationStatus: 'verified',
          createdBy: adminId,
        },
        {
          title: 'Huffman Coding File Compression Utility',
          difficulty: 'advanced',
          category: 'data_structures_algorithms',
          description: 'Lossless text and file compression engine implementing Huffman Coding using priority queues and binary prefix trees.',
          learningObjectives: [
            'Master frequency analysis and variable-length prefix codes',
            'Construct binary trie trees using min-heaps',
            'Perform bit-level manipulation and binary file serialization',
          ],
          requirements: ['C++ or Java or Python 3.9+'],
          recommendedTechnologies: ['C++', 'Python', 'Binary File I/O'],
          steps: [
            {
              stepNumber: 1,
              title: 'Character Frequency Counting',
              description: 'Build frequency map of all bytes in the source text.',
              codeSnippet: 'unordered_map<char, int> freq; for (char c : text) freq[c]++;',
              language: 'cpp',
            },
            {
              stepNumber: 2,
              title: 'Build Huffman Tree with Min-Heap',
              description: 'Combine lowest frequency nodes iteratively into a prefix tree.',
              codeSnippet: 'priority_queue<Node*, vector<Node*>, Compare> pq;',
              language: 'cpp',
            },
          ],
          sourceCodeUrl: 'https://github.com/Shelema-bot',
          testingInstructions: 'Compress a text file and verify decompressed output matches original SHA256 checksum.',
          expectedOutput: 'Compression ratio of 40-60% on standard text files.',
          isAiGenerated: false,
          verificationStatus: 'verified',
          createdBy: adminId,
        },
      ]);
      console.log('✅ [Education Seeds] Seeded initial worked projects.');
    }

    // Ingest authentic university & telegram documents
    await seedUniversityDocuments();

    // Seed Grade 9-10, Remedial, and Freshman tracks idempotently
    await seedFoundationalEducationData();
  } catch (err) {
    console.error('❌ [Education Sub-Seeds Error]:', err.message);
  }
};

module.exports = { seedEducationData };
