/**
 * Bedo Academy-aligned Ethiopian Curriculum Content Data
 * Covers: Grade 9-10 (Secondary), Remedial Program, and Freshman Program.
 * Includes unit-by-unit low-data lessons, worked examples, study notes, and practice quizzes.
 */

const courseUnitsByCode = {
  // ---------------- GRADE 9 ----------------
  MATH0901: [
    {
      unitNumber: 1,
      title: 'The Number System & Sets',
      summary: 'Operations on real numbers, rational vs irrational numbers, Venn diagrams, and set operations.',
      keyConcepts: ['Union (A ∪ B), Intersection (A ∩ B), Complement', 'Absolute value |x|', 'Laws of exponents & radicals'],
      workedExample: 'Problem: Simplify √50 + √18.\nStep 1: √50 = √(25×2) = 5√2.\nStep 2: √18 = √(9×2) = 3√2.\nStep 3: 5√2 + 3√2 = 8√2.',
      estimatedMinutes: 25,
    },
    {
      unitNumber: 2,
      title: 'Linear & Quadratic Equations',
      summary: 'Solving systems of linear equations, factoring quadratics, completing the square, and the quadratic formula.',
      keyConcepts: ['Quadratic Formula: x = (-b ± √(b² - 4ac)) / 2a', 'Discriminant Δ = b² - 4ac', 'Substitution & Elimination'],
      workedExample: 'Problem: Solve x² - 5x + 6 = 0.\nStep 1: Find two numbers multiplying to +6 and adding to -5 → -2 and -3.\nStep 2: Factor: (x - 2)(x - 3) = 0.\nAnswer: x = 2 or x = 3.',
      estimatedMinutes: 30,
    },
    {
      unitNumber: 3,
      title: 'Plane Geometry & Trigonometry',
      summary: 'Congruence and similarity of triangles, Pythagorean theorem, and right-triangle trigonometric ratios.',
      keyConcepts: ['sin θ = Opp/Hyp, cos θ = Adj/Hyp, tan θ = Opp/Adj', 'a² + b² = c²', 'SSS, SAS, ASA congruence'],
      workedExample: 'Problem: Right triangle with legs 6 cm and 8 cm.\nStep 1: Hypotenuse c = √(6² + 8²) = √(36 + 64) = √100 = 10 cm.\nStep 2: sin θ (opposite 6) = 6/10 = 0.6.',
      estimatedMinutes: 25,
    },
  ],
  PHYS0901: [
    {
      unitNumber: 1,
      title: 'Vectors & Uniform Motion',
      summary: 'Scalar vs vector quantities, vector resolution, displacement, velocity, and uniformly accelerated motion.',
      keyConcepts: ['v = u + at', 's = ut + ½at²', 'v² = u² + 2as', 'Resultant R = √(Rx² + Ry²)'],
      workedExample: 'Problem: A car starts from rest (u=0) and accelerates at 2 m/s² for 5 s.\nStep 1: v = u + at = 0 + 2(5) = 10 m/s.\nStep 2: s = ½(2)(5²) = 25 m.',
      estimatedMinutes: 25,
    },
    {
      unitNumber: 2,
      title: 'Dynamics, Work, Energy & Power',
      summary: 'Newton laws of motion, friction, mechanical work, kinetic/potential energy, and conservation of energy.',
      keyConcepts: ['F = ma', 'W = F·d·cos θ', 'KE = ½mv²', 'PE = mgh', 'Power P = W/t'],
      workedExample: 'Problem: A 4 kg mass is lifted 5 m (g = 10 m/s²).\nStep 1: PE = mgh = 4 × 10 × 5 = 200 J.',
      estimatedMinutes: 25,
    },
  ],
  CHEM0901: [
    {
      unitNumber: 1,
      title: 'Atomic Structure & Periodic Table',
      summary: 'Subatomic particles, atomic number, mass number, isotopes, electron shells, and periodic trends.',
      keyConcepts: ['Protons (+), Neutrons (0), Electrons (-)', 'Octet rule', 'Ionization energy & electronegativity trends'],
      workedExample: 'Problem: Find protons, neutrons, and electrons in ¹⁶₈O.\nAtomic number Z = 8 → 8 protons, 8 electrons.\nNeutrons = A - Z = 16 - 8 = 8 neutrons.',
      estimatedMinutes: 20,
    },
    {
      unitNumber: 2,
      title: 'Chemical Bonding & Stoichiometry',
      summary: 'Ionic, covalent, and metallic bonds; balancing chemical equations and mole calculations.',
      keyConcepts: ['Moles n = mass / Molar Mass', 'Avogadro number = 6.022 × 10²³', 'Law of Conservation of Mass'],
      workedExample: 'Problem: Balance H₂ + O₂ → H₂O.\nStep 1: Count atoms: 2 O on left, 1 O on right.\nStep 2: 2H₂ + O₂ → 2H₂O (4 H and 2 O on both sides).',
      estimatedMinutes: 25,
    },
  ],
  BIOL0901: [
    {
      unitNumber: 1,
      title: 'Cell Biology & Microscopy',
      summary: 'Prokaryotic vs eukaryotic cells, cell organelles, osmosis, diffusion, and active transport.',
      keyConcepts: ['Mitochondria (ATP), Nucleus (DNA), Chloroplast (Photosynthesis)', 'Osmosis across semi-permeable membrane'],
      workedExample: 'Comparison: Plant cells have a rigid cellulose cell wall, chloroplasts, and a large central vacuole; animal cells lack cell walls and chloroplasts.',
      estimatedMinutes: 20,
    },
    {
      unitNumber: 2,
      title: 'Cellular Energetics & Human Physiology',
      summary: 'Photosynthesis, aerobic vs anaerobic respiration, digestive enzymes, and circulatory system.',
      keyConcepts: ['6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', 'Enzymes are biological catalysts', '36-38 ATP in aerobic respiration'],
      workedExample: 'Reaction: Aerobic respiration breaks down glucose with oxygen inside mitochondria to produce CO₂, H₂O, and 36-38 ATP molecules.',
      estimatedMinutes: 25,
    },
  ],
  ENGL0901: [
    {
      unitNumber: 1,
      title: 'Tenses, Clause Structure & Reading Skills',
      summary: 'Present/past/future perfect tenses, active and passive voice, skimming, and scanning academic texts.',
      keyConcepts: ['Passive: Object + be + Past Participle', 'Topic sentence & supporting details', 'Context clues'],
      workedExample: 'Transform to Passive: "Students read the textbook."\nAnswer: "The textbook is read by students."',
      estimatedMinutes: 20,
    },
  ],
  IT0902: [
    {
      unitNumber: 1,
      title: 'Computer Systems, Software & Spreadsheets',
      summary: 'Input/output hardware, operating systems, binary data representation, and Excel/Calc formulas.',
      keyConcepts: ['CPU (ALU + CU), RAM vs ROM', 'SUM(), AVERAGE(), IF() formulas', 'Cyber hygiene & strong passwords'],
      workedExample: 'Formula: =IF(A2>=50, "Pass", "Fail") checks if cell A2 is at least 50 and outputs Pass or Fail.',
      estimatedMinutes: 20,
    },
  ],

  // ---------------- GRADE 10 ----------------
  MATH1001: [
    {
      unitNumber: 1,
      title: 'Polynomial, Exponential & Logarithmic Functions',
      summary: 'Remainder & factor theorems, laws of exponents, logarithms, and graphing exponential growth.',
      keyConcepts: ['log_b(xy) = log_b(x) + log_b(y)', 'b^y = x ⇔ log_b(x) = y', 'Factor Theorem: P(c)=0 ⇒ (x-c) divides P(x)'],
      workedExample: 'Problem: Solve log₂(x) + log₂(x - 2) = 3.\nStep 1: log₂(x(x - 2)) = 3 ⇒ x² - 2x = 2³ = 8.\nStep 2: x² - 2x - 8 = 0 ⇒ (x - 4)(x + 2) = 0.\nSince x > 2, Answer: x = 4.',
      estimatedMinutes: 30,
    },
    {
      unitNumber: 2,
      title: 'Coordinate Geometry & Trigonometric Identities',
      summary: 'Distance & midpoint formulas, equation of a circle, and fundamental trig identities.',
      keyConcepts: ['d = √((x₂-x₁)² + (y₂-y₁)²)', 'sin²θ + cos²θ = 1', '1 + tan²θ = sec²θ'],
      workedExample: 'Problem: Find distance between A(1, 2) and B(4, 6).\nStep 1: d = √((4-1)² + (6-2)²) = √(9 + 16) = √25 = 5.',
      estimatedMinutes: 25,
    },
  ],
  PHYS1001: [
    {
      unitNumber: 1,
      title: 'Electrostatics & Current Electricity',
      summary: 'Coulomb law, electric field, Ohm law, series and parallel resistor networks, and electrical power.',
      keyConcepts: ['V = IR', 'Series: R_total = R₁ + R₂', 'Parallel: 1/R_total = 1/R₁ + 1/R₂', 'P = IV = I²R'],
      workedExample: 'Problem: Two 6 Ω resistors in parallel across 12 V.\nStep 1: 1/R = 1/6 + 1/6 = 2/6 ⇒ R_total = 3 Ω.\nStep 2: Current I = V/R = 12 / 3 = 4 A.',
      estimatedMinutes: 25,
    },
    {
      unitNumber: 2,
      title: 'Electromagnetism & Wave Optics',
      summary: 'Magnetic fields, Faraday electromagnetic induction, reflection, refraction, and Snell law.',
      keyConcepts: ['n₁ sin θ₁ = n₂ sin θ₂', '1/f = 1/u + 1/v', 'v = fλ'],
      workedExample: 'Problem: A wave has frequency 50 Hz and wavelength 4 m.\nWave speed v = fλ = 50 × 4 = 200 m/s.',
      estimatedMinutes: 25,
    },
  ],
  CHEM1001: [
    {
      unitNumber: 1,
      title: 'Acids, Bases, Salts & Electrochemistry',
      summary: 'Arrhenius & Brønsted-Lowry theories, pH scale, neutralization, electrolysis, and galvanic cells.',
      keyConcepts: ['pH = -log[H⁺]', 'pH + pOH = 14', 'Oxidation is Loss, Reduction is Gain (OIL RIG)'],
      workedExample: 'Problem: Find the pH of a 0.001 M HCl solution.\nStep 1: [H⁺] = 10⁻³ M.\nStep 2: pH = -log(10⁻³) = 3.',
      estimatedMinutes: 25,
    },
    {
      unitNumber: 2,
      title: 'Introduction to Organic Chemistry',
      summary: 'Homologous series of alkanes, alkenes, alkynes, functional groups, and IUPAC naming.',
      keyConcepts: ['Alkanes: C_n H_{2n+2}', 'Alkenes: C_n H_{2n}', 'Alkynes: C_n H_{2n-2}'],
      workedExample: 'Problem: Molecular formula of propene (3 carbons, 1 double bond).\nSince n = 3 in C_n H_{2n}, Propene = C₃H₆.',
      estimatedMinutes: 25,
    },
  ],
  BIOL1001: [
    {
      unitNumber: 1,
      title: 'Genetics, DNA & Biotechnology',
      summary: 'Mendelian monohybrid/dihybrid crosses, DNA double helix, base pairing, and genetic engineering.',
      keyConcepts: ['A pairs with T, C pairs with G', 'Genotype vs Phenotype', '3:1 F2 monohybrid ratio'],
      workedExample: 'Cross: Tt × Tt.\nOffspring genotypes: 1 TT : 2 Tt : 1 tt.\nPhenotypic ratio: 3 Tall : 1 Short.',
      estimatedMinutes: 25,
    },
  ],
  ENGL1001: [
    {
      unitNumber: 1,
      title: 'Reported Speech, Conditionals & Academic Essays',
      summary: 'Direct vs indirect speech, Zero/First/Second/Third conditionals, and argumentative essay structure.',
      keyConcepts: ['If + Past Simple, would + V1 (2nd Conditional)', 'Thesis statement + Topic sentences'],
      workedExample: 'Direct: He said, "I am studying physics."\nReported: He said that he was studying physics.',
      estimatedMinutes: 20,
    },
  ],
  IT1002: [
    {
      unitNumber: 1,
      title: 'Databases, HTML/CSS & Algorithms',
      summary: 'Primary/foreign keys, SQL SELECT basics, semantic HTML5 tags, CSS box model, and flowcharts.',
      keyConcepts: ['Primary Key uniquely identifies each row', '<h1>, <p>, <a> HTML tags', 'Flowchart decision diamond'],
      workedExample: 'SQL Query: SELECT name, grade FROM students WHERE grade = 10 ORDER BY name ASC;',
      estimatedMinutes: 25,
    },
  ],

  // ---------------- REMEDIAL ----------------
  'REM-MATH101': [
    {
      unitNumber: 1,
      title: 'Functions, Inverse Functions & Conic Sections',
      summary: 'Domain and range, composition f(g(x)), inverse functions, parabolas, ellipses, and hyperbolas.',
      keyConcepts: ['(f ∘ g)(x) = f(g(x))', 'Circle: (x-h)² + (y-k)² = r²', 'One-to-one horizontal line test'],
      workedExample: 'Problem: If f(x) = 2x + 3 and g(x) = x², find f(g(2)).\nStep 1: g(2) = 2² = 4.\nStep 2: f(4) = 2(4) + 3 = 11.',
      estimatedMinutes: 30,
    },
    {
      unitNumber: 2,
      title: 'Matrices, Determinants & Calculus Limits',
      summary: 'Matrix operations, 2×2 and 3×3 determinants, Cramer rule, and evaluating limits.',
      keyConcepts: ['det([[a,b],[c,d]]) = ad - bc', 'A⁻¹ exists iff det(A) ≠ 0', 'L’Hôpital / factoring indeterminate 0/0'],
      workedExample: 'Problem: Evaluate lim(x→2) (x² - 4)/(x - 2).\nFactor numerator: (x - 2)(x + 2)/(x - 2) = x + 2.\nSubstitute x = 2 → Answer: 4.',
      estimatedMinutes: 30,
    },
  ],
  'REM-PHYS101': [
    {
      unitNumber: 1,
      title: 'Projectile Motion, Momentum & Rotational Dynamics',
      summary: '2D kinematics, impulse-momentum theorem, elastic/inelastic collisions, torque, and angular momentum.',
      keyConcepts: ['Range R = v₀² sin(2θ) / g', 'p = mv', 'τ = rF sin θ', 'Impulse J = FΔt = Δp'],
      workedExample: 'Problem: A 2 kg ball moving at 6 m/s collides elastically with a wall and rebounds at 6 m/s.\nImpulse Δp = m(v_f - v_i) = 2(-6 - 6) = -24 N·s (magnitude 24 N·s).',
      estimatedMinutes: 30,
    },
    {
      unitNumber: 2,
      title: 'Fluid Mechanics, Thermodynamics & Circuits',
      summary: 'Pascal principle, Archimedes buoyancy, Bernoulli equation, First Law of Thermodynamics, and Kirchhoff laws.',
      keyConcepts: ['ΔU = Q - W', 'P = P₀ + ρgh', 'Kirchhoff Loop & Junction Rules'],
      workedExample: 'Problem: 500 J of heat added to a gas doing 200 J of work.\nΔU = Q - W = 500 - 200 = 300 J.',
      estimatedMinutes: 30,
    },
  ],
  'REM-CHEM101': [
    {
      unitNumber: 1,
      title: 'Stoichiometry, Gas Laws & Solution Molarity',
      summary: 'Limiting reactants, ideal gas equation PV = nRT, molarity, molality, and dilution M₁V₁ = M₂V₂.',
      keyConcepts: ['PV = nRT', 'Molarity M = moles solute / L solution', 'M₁V₁ = M₂V₂'],
      workedExample: 'Problem: How many mL of 6 M HCl are needed to prepare 300 mL of 2 M HCl?\nStep 1: 6 × V₁ = 2 × 300 ⇒ V₁ = 600 / 6 = 100 mL.',
      estimatedMinutes: 25,
    },
    {
      unitNumber: 2,
      title: 'Chemical Equilibrium & Reaction Kinetics',
      summary: 'Rate laws, activation energy, equilibrium constant Kc, and Le Chatelier principle.',
      keyConcepts: ['Kc = [Products]/[Reactants]', 'Le Chatelier Principle', 'Catalysts lower activation energy Ea'],
      workedExample: 'Exothermic reaction A ⇌ B + heat: Increasing temperature shifts equilibrium left toward reactants A.',
      estimatedMinutes: 25,
    },
  ],
  'REM-BIOL101': [
    {
      unitNumber: 1,
      title: 'Molecular Genetics, Enzymes & Homeostasis',
      summary: 'Enzyme kinetics, DNA replication, transcription/translation, and feedback regulation.',
      keyConcepts: ['DNA → mRNA (Transcription) → Protein (Translation)', 'Competitive vs Non-competitive inhibition'],
      workedExample: 'Codon Example: DNA template TAC → mRNA AUG (Start codon, Methionine).',
      estimatedMinutes: 25,
    },
  ],
  'REM-ENGL101': [
    {
      unitNumber: 1,
      title: 'Academic Grammar, Cohesion & Essay Writing',
      summary: 'Subject-verb agreement, modifiers, transitions, thesis development, and critical reading.',
      keyConcepts: ['Either/or agreement with nearest subject', 'Paragraph unity & coherence'],
      workedExample: 'Correction: "Neither the teacher nor the students WAS ready" → "Neither the teacher nor the students WERE ready."',
      estimatedMinutes: 20,
    },
  ],
  'REM-ECON102': [
    {
      unitNumber: 1,
      title: 'Supply, Demand, Elasticity & GDP',
      summary: 'Market equilibrium, price elasticity of demand, inflation, unemployment, and fiscal/monetary policy.',
      keyConcepts: ['Ed = %ΔQ / %ΔP', 'GDP = C + I + G + (X - M)', 'Law of Demand'],
      workedExample: 'Problem: If price rises 10% and quantity demanded falls 20%, Ed = |-20% / 10%| = 2.0 (Elastic).',
      estimatedMinutes: 25,
    },
  ],

  // ---------------- FRESHMAN ----------------
  FLEN1011: [
    {
      unitNumber: 1,
      title: 'Active Listening, Note-Taking & Study Skills',
      summary: 'Cornell note-taking system, identifying main ideas vs supporting evidence, and academic integrity.',
      keyConcepts: ['Cornell Method (Cue, Notes, Summary)', 'Skimming vs Scanning', 'Avoiding plagiarism via paraphrasing'],
      workedExample: 'Structure: Write key terms in the left 25% cue column, lecture details on the right, and a 3-sentence summary at the bottom.',
      estimatedMinutes: 25,
    },
    {
      unitNumber: 2,
      title: 'Grammar in Context & Academic Paragraphing',
      summary: 'Relative clauses, conditionals, passive structures in scientific writing, and paragraph cohesion.',
      keyConcepts: ['Defining vs Non-defining relative clauses', 'Cohesive devices (However, Consequently, Moreover)'],
      workedExample: 'Sentence Combining: "AAU is Ethiopia’s oldest university. It was founded in 1950."\n→ "AAU, which was founded in 1950, is Ethiopia’s oldest university."',
      estimatedMinutes: 25,
    },
  ],
  MATH1011F: [
    {
      unitNumber: 1,
      title: 'Propositional Logic & Set Theory',
      summary: 'Truth tables, logical equivalence, tautologies, quantifiers (∀, ∃), and set algebra.',
      keyConcepts: ['p ⇒ q ≡ ¬p ∨ q', 'De Morgan Laws: ¬(p ∧ q) ≡ ¬p ∨ ¬q', 'Contrapositive: ¬q ⇒ ¬p'],
      workedExample: 'Problem: Negate "∀x ∈ ℝ, x² ≥ 0".\nAnswer: "∃x ∈ ℝ such that x² < 0".',
      estimatedMinutes: 30,
    },
    {
      unitNumber: 2,
      title: 'Real & Complex Numbers, Functions & Conics',
      summary: 'Mathematical induction, complex arithmetic (a + bi), De Moivre theorem, and analytic conics.',
      keyConcepts: ['i² = -1', '|a + bi| = √(a² + b²)', 'Ellipse: x²/a² + y²/b² = 1'],
      workedExample: 'Problem: Multiply (3 + 2i)(1 - 4i).\n= 3 - 12i + 2i - 8i² = 3 - 10i + 8 = 11 - 10i.',
      estimatedMinutes: 30,
    },
  ],
  PHYS1011: [
    {
      unitNumber: 1,
      title: 'Measurement, Kinematics & Conservation Laws',
      summary: 'Dimensional analysis, projectile motion, work-energy theorem, and linear/angular momentum conservation.',
      keyConcepts: ['Significant figures', 'W_net = ΔKE', 'L = Iω', 'Escape velocity'],
      workedExample: 'Problem: Check dimensional consistency of s = ½at².\n[a] = L·T⁻², [t²] = T² → [a·t²] = L (Length), matching displacement s.',
      estimatedMinutes: 30,
    },
    {
      unitNumber: 2,
      title: 'Fluids, Oscillations & Heat Transfer',
      summary: 'Continuity equation A₁v₁ = A₂v₂, simple harmonic motion, thermal expansion, and ideal gas laws.',
      keyConcepts: ['T = 2π√(L/g) for pendulum', 'Q = mcΔT', 'A₁v₁ = A₂v₂'],
      workedExample: 'Problem: A pipe narrows from area 4 cm² (speed 2 m/s) to 2 cm².\nv₂ = (A₁/A₂)v₁ = (4/2) × 2 = 4 m/s.',
      estimatedMinutes: 25,
    },
  ],
  PSYC1011: [
    {
      unitNumber: 1,
      title: 'Foundations of Psychology & Human Learning',
      summary: 'Major psychological perspectives, classical & operant conditioning, memory encoding, and motivation.',
      keyConcepts: ['Pavlov Classical Conditioning (UCS, UCR, CS, CR)', 'Skinner Reinforcement vs Punishment', 'Short-term vs Long-term Memory'],
      workedExample: 'Scenario: Studying consistently to earn an A grade (adding a desirable reward) is Positive Reinforcement.',
      estimatedMinutes: 25,
    },
  ],
  LOCT1011: [
    {
      unitNumber: 1,
      title: 'Arguments, Validity & Informal Fallacies',
      summary: 'Deductive validity & soundness, inductive strength, Modus Ponens/Tollens, and everyday fallacies.',
      keyConcepts: ['Valid + All True Premises = Sound', 'Modus Ponens vs Modus Tollens', 'Ad Hominem, Straw Man, Appeal to Ignorance'],
      workedExample: 'Modus Tollens: If it rains (P), the ground is wet (Q). The ground is NOT wet (¬Q). Therefore, it did NOT rain (¬P).',
      estimatedMinutes: 25,
    },
  ],
  GEES1011: [
    {
      unitNumber: 1,
      title: 'Geology, Topography & Climate of Ethiopia',
      summary: 'Physiographic regions of Ethiopia, Rift Valley formation, agro-ecological zones (Dega, Woina Dega, Kolla), and river basins.',
      keyConcepts: ['Wurch, Dega, Woina Dega, Kolla, Bereha zones', 'Abay (Blue Nile), Awash, Wabe Shebelle basins', 'ITCZ seasonal rainfall'],
      workedExample: 'Classification: Woina Dega spans 1,500–2,300 m elevation and is Ethiopia’s primary teff and cereal farming belt.',
      estimatedMinutes: 25,
    },
  ],
  EMTE1012: [
    {
      unitNumber: 1,
      title: 'Data Science, AI, IoT & Cloud Technologies',
      summary: 'Data vs information, machine learning types, Internet of Things sensors, AR/VR, and cybersecurity ethics.',
      keyConcepts: ['Supervised vs Unsupervised ML', 'IoT Architecture (Sensors → Gateway → Cloud)', 'Big Data 5 Vs'],
      workedExample: 'Classification: Training a spam detector on emails already labeled "Spam" or "Not Spam" is Supervised Learning.',
      estimatedMinutes: 25,
    },
  ],
  ECON1012: [
    {
      unitNumber: 1,
      title: 'Consumer Choice, Market Structures & Macroeconomics',
      summary: 'Utility maximization, perfect competition vs monopoly, national income accounting, and monetary policy.',
      keyConcepts: ['Marginal Utility MU = ΔTU/ΔQ', 'Real GDP = Nominal GDP adjusted for inflation', 'Central bank interest rate tools'],
      workedExample: 'Problem: Nominal GDP = 120B, GDP Deflator = 120. Real GDP = (120B / 120) × 100 = 100B.',
      estimatedMinutes: 25,
    },
  ],
  ENTR1012: [
    {
      unitNumber: 1,
      title: 'Opportunity Recognition, Business Model Canvas & Financing',
      summary: 'Entrepreneurial mindset, Value Proposition, 9 blocks of Business Model Canvas, and Ethiopian SME financing.',
      keyConcepts: ['9 BMC Blocks (Value Prop, Channels, Revenue, Cost)', 'Bootstrapping vs Equity vs Microfinance'],
      workedExample: 'Canvas Example: A low-data learning bot delivers Instant Study Notes (Value Prop) via Telegram (Channel) to students (Customer Segment).',
      estimatedMinutes: 25,
    },
  ],
};

const studyGuideFiles = [
  // Grade 9-10
  {
    level: 'grade_9_10',
    courseCode: 'PHYS0901',
    title: 'Grade 9 Physics: Vectors, Motion, Work & Energy Study Guide',
    description: 'Ethiopian MoE Grade 9 Physics unit summary with kinematic equations, Newton laws, and solved examples.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Grade9_Physics_Study_Guide.pdf',
    body: `Ethiopian Ministry of Education - Grade 9 Physics\nUnit 1: Vectors & Scalar Quantities\nUnit 2: Uniformly Accelerated Motion (v=u+at, s=ut+1/2at^2)\nUnit 3: Newton's Laws of Motion & Friction\nUnit 4: Work, Kinetic Energy (1/2mv^2), Potential Energy (mgh) & Power`,
  },
  {
    level: 'grade_9_10',
    courseCode: 'CHEM0901',
    title: 'Grade 9 Chemistry: Atomic Theory, Bonding & Equations Handout',
    description: 'Concise study notes on atomic structure, periodic table trends, ionic/covalent bonds, and balancing equations.',
    documentType: 'student_handout',
    fileName: 'MoE_Grade9_Chemistry_Handout.pdf',
    body: `Ethiopian Ministry of Education - Grade 9 Chemistry\nUnit 1: Atomic Structure & Electron Configuration\nUnit 2: Periodic Classification & Trends\nUnit 3: Ionic, Covalent & Metallic Bonding\nUnit 4: Balancing Chemical Equations & Mole Calculations`,
  },
  {
    level: 'grade_9_10',
    courseCode: 'BIOL0901',
    title: 'Grade 9 Biology: Cell Biology, Respiration & Human Physiology',
    description: 'Low-data revision guide covering cell organelles, osmosis, photosynthesis, and cellular respiration.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Grade9_Biology_Notes.pdf',
    body: `Ethiopian Ministry of Education - Grade 9 Biology\nUnit 1: Cell Theory & Organelles (Nucleus, Mitochondria, Chloroplasts)\nUnit 2: Diffusion, Osmosis & Active Transport\nUnit 3: Enzymes, Photosynthesis & Cellular Respiration`,
  },
  {
    level: 'grade_9_10',
    courseCode: 'MATH1001',
    title: 'Grade 10 Mathematics: Polynomials, Logarithms & Coordinate Geometry',
    description: 'Complete Grade 10 math exam prep handbook with logarithm rules, remainder theorem, and trig identities.',
    documentType: 'exam_prep',
    fileName: 'MoE_Grade10_Mathematics_Prep.pdf',
    body: `Ethiopian Ministry of Education - Grade 10 Mathematics\nUnit 1: Polynomial Functions & Factor Theorem\nUnit 2: Exponential & Logarithmic Equations\nUnit 3: Coordinate Geometry (Distance, Slope, Circle Equations)\nUnit 4: Trigonometric Identities (sin^2 + cos^2 = 1)`,
  },
  {
    level: 'grade_9_10',
    courseCode: 'PHYS1001',
    title: 'Grade 10 Physics: Electricity, Circuits, Magnetism & Optics Guide',
    description: 'Solved circuit problems (series & parallel), Ohm law, electromagnetic induction, and Snell law.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Grade10_Physics_Guide.pdf',
    body: `Ethiopian Ministry of Education - Grade 10 Physics\nUnit 1: Electrostatics & Coulomb's Law\nUnit 2: DC Circuits, Ohm's Law (V=IR), Series & Parallel Resistors\nUnit 3: Magnetism & Electromagnetic Induction\nUnit 4: Wave Optics & Snell's Law`,
  },
  {
    level: 'grade_9_10',
    courseCode: 'IT1002',
    title: 'Grade 10 Information Technology: Databases, HTML/CSS & Flowcharts',
    description: 'Practical IT handout covering relational keys, basic SQL queries, HTML5/CSS3, and algorithmic flowcharts.',
    documentType: 'lab_manual',
    fileName: 'MoE_Grade10_IT_Practical_Guide.pdf',
    body: `Ethiopian Ministry of Education - Grade 10 IT\nUnit 1: Database Design, Primary & Foreign Keys, Basic SQL\nUnit 2: Web Design with HTML5 & CSS3\nUnit 3: Problem Solving with Flowcharts & Pseudocode`,
  },

  // Remedial
  {
    level: 'remedial',
    courseCode: 'REM-PHYS101',
    title: 'Remedial Physics: Mechanics, Thermodynamics & Circuits Compendium',
    description: 'Intensive university Remedial Physics workbook covering 2D projectiles, collisions, heat, and Kirchhoff rules.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Remedial_Physics_Compendium.pdf',
    body: `Ethiopian University Remedial Program - Physics\nModule 1: Projectile Motion & Collisions\nModule 2: Rotational Dynamics & Torque\nModule 3: Fluid Mechanics & Thermodynamics (dU = Q - W)\nModule 4: Electrostatics & Kirchhoff Circuit Rules`,
  },
  {
    level: 'remedial',
    courseCode: 'REM-CHEM101',
    title: 'Remedial Chemistry: Stoichiometry, Gas Laws & Equilibrium Notes',
    description: 'Essential Remedial Chemistry equations and worked examples for Natural Science stream students.',
    documentType: 'student_handout',
    fileName: 'MoE_Remedial_Chemistry_Notes.pdf',
    body: `Ethiopian University Remedial Program - Chemistry\nModule 1: Limiting Reactants & Molarity (M1V1 = M2V2)\nModule 2: Ideal Gas Law (PV = nRT)\nModule 3: Chemical Kinetics, Equilibrium (Kc) & Le Chatelier Principle`,
  },
  {
    level: 'remedial',
    courseCode: 'REM-BIOL101',
    title: 'Remedial Biology: Molecular Genetics, Enzymes & Physiology Review',
    description: 'Comprehensive Remedial Biology notes covering DNA transcription/translation, enzymes, and homeostasis.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Remedial_Biology_Review.pdf',
    body: `Ethiopian University Remedial Program - Biology\nModule 1: Enzyme Kinetics & Inhibition\nModule 2: DNA Replication, Transcription & Translation\nModule 3: Mendelian & Molecular Genetics`,
  },
  {
    level: 'remedial',
    courseCode: 'REM-ECON102',
    title: 'Remedial Economics: Supply, Demand, Elasticity & Macroeconomics',
    description: 'Core micro and macroeconomics revision notes for Social Science Remedial students.',
    documentType: 'student_handout',
    fileName: 'MoE_Remedial_Economics_Notes.pdf',
    body: `Ethiopian University Remedial Program - Economics\nModule 1: Demand, Supply & Market Equilibrium\nModule 2: Price Elasticity of Demand & Supply\nModule 3: GDP, Inflation & Fiscal/Monetary Policy`,
  },

  // Freshman
  {
    level: 'freshman',
    courseCode: 'FLEN1011',
    title: 'Freshman Communicative English I: Academic Study & Writing Guide',
    description: 'Harmonized Freshman English module notes on Cornell note-taking, grammar, and paragraph coherence.',
    documentType: 'student_handout',
    fileName: 'MoE_Freshman_Communicative_English_I.pdf',
    body: `Ethiopian University Freshman Program - FLEN1011\nUnit 1: Study Skills & Cornell Note-Taking\nUnit 2: Academic Listening & Reading Comprehension\nUnit 3: Grammar in Context (Clauses, Conditionals, Passive)\nUnit 4: Paragraph Development & Paraphrasing`,
  },
  {
    level: 'freshman',
    courseCode: 'MATH1011F',
    title: 'Freshman Mathematics for Natural Sciences: Logic, Sets & Complex Numbers',
    description: 'Complete harmonized Freshman Math notes with truth tables, quantifiers, induction, and conics.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Freshman_Mathematics_Natural_Sciences.pdf',
    body: `Ethiopian University Freshman Program - MATH1011\nChapter 1: Propositional Logic & Quantifiers\nChapter 2: Real & Complex Number Systems\nChapter 3: Functions, Polynomials & Rational Functions\nChapter 4: Analytic Geometry & Conic Sections`,
  },
  {
    level: 'freshman',
    courseCode: 'PHYS1011',
    title: 'Freshman General Physics: Mechanics, Fluids & Oscillations Notes',
    description: 'Harmonized Freshman General Physics module covering dimensional analysis, kinematics, energy, and fluids.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Freshman_General_Physics.pdf',
    body: `Ethiopian University Freshman Program - PHYS1011\nChapter 1: Preliminaries & Dimensional Analysis\nChapter 2: Kinematics & Dynamics in 1D/2D\nChapter 3: Work, Energy & Conservation Laws\nChapter 4: Fluid Mechanics & Simple Harmonic Motion`,
  },
  {
    level: 'freshman',
    courseCode: 'PSYC1011',
    title: 'Freshman General Psychology: Conditioning, Memory & Life Skills',
    description: 'Harmonized Freshman Psychology handout covering classical/operant conditioning, memory, and personality.',
    documentType: 'student_handout',
    fileName: 'MoE_Freshman_General_Psychology.pdf',
    body: `Ethiopian University Freshman Program - PSYC1011\nChapter 1: Essence & Schools of Psychology\nChapter 2: Sensation, Perception & Learning Theories\nChapter 3: Memory, Forgetting & Motivation\nChapter 4: Personality & Academic Life Skills`,
  },
  {
    level: 'freshman',
    courseCode: 'EMTE1012',
    title: 'Freshman Emerging Technologies: AI, Data Science, IoT & Cloud Guide',
    description: 'Harmonized Freshman module exploring Artificial Intelligence, IoT architectures, Big Data, and AR/VR.',
    documentType: 'lecture_notes',
    fileName: 'MoE_Freshman_Emerging_Technologies.pdf',
    body: `Ethiopian University Freshman Program - EMTE1012\nChapter 1: Evolution of Industrial Revolutions\nChapter 2: Data Science & Big Data Analytics\nChapter 3: Artificial Intelligence & Machine Learning\nChapter 4: Internet of Things (IoT) & Augmented Reality`,
  },
  {
    level: 'freshman',
    courseCode: 'ENTR1012',
    title: 'Freshman Entrepreneurship: Business Model Canvas & Venture Planning',
    description: 'Practical guide to opportunity recognition, the 9-block Business Model Canvas, and SME financing.',
    documentType: 'project_guide',
    fileName: 'MoE_Freshman_Entrepreneurship_Guide.pdf',
    body: `Ethiopian University Freshman Program - ENTR1012\nChapter 1: Entrepreneurial Mindset & Innovation\nChapter 2: Business Model Canvas (9 Building Blocks)\nChapter 3: Marketing, Operations & Venture Financing`,
  },
];

const trackAssessments = [
  // Grade 9-10 Quizzes
  {
    level: 'grade_9_10',
    courseCode: 'PHYS0901',
    title: 'Grade 9 Physics: Motion, Force & Energy Quiz',
    instructions: 'Practice questions aligned with the Ethiopian Grade 9 Physics curriculum.',
    assessmentType: 'quiz',
    timeLimitMinutes: 20,
    difficulty: 'beginner',
    questions: [
      {
        questionText: 'A body of mass 5 kg is accelerated at 4 m/s². What is the net force acting on it?',
        options: [
          { optionId: 'A', text: '9 N', isCorrect: false },
          { optionId: 'B', text: '20 N', isCorrect: true, explanation: 'By Newton Second Law, F = m × a = 5 kg × 4 m/s² = 20 N.' },
          { optionId: 'C', text: '1.25 N', isCorrect: false },
          { optionId: 'D', text: '40 N', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'Which of the following is a vector quantity?',
        options: [
          { optionId: 'A', text: 'Mass', isCorrect: false },
          { optionId: 'B', text: 'Temperature', isCorrect: false },
          { optionId: 'C', text: 'Velocity', isCorrect: true, explanation: 'Velocity has both magnitude and direction, making it a vector quantity.' },
          { optionId: 'D', text: 'Speed', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'What is the kinetic energy of a 2 kg object moving at 3 m/s?',
        options: [
          { optionId: 'A', text: '6 J', isCorrect: false },
          { optionId: 'B', text: '9 J', isCorrect: true, explanation: 'KE = ½mv² = ½ × 2 × 3² = 9 Joules.' },
          { optionId: 'C', text: '18 J', isCorrect: false },
          { optionId: 'D', text: '3 J', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'grade_9_10',
    courseCode: 'CHEM0901',
    title: 'Grade 9 Chemistry: Atoms & Bonding Quiz',
    instructions: 'Test your understanding of atomic structure, periodic trends, and chemical bonding.',
    assessmentType: 'quiz',
    timeLimitMinutes: 20,
    difficulty: 'beginner',
    questions: [
      {
        questionText: 'Which subatomic particle determines the atomic number of an element?',
        options: [
          { optionId: 'A', text: 'Neutron', isCorrect: false },
          { optionId: 'B', text: 'Proton', isCorrect: true, explanation: 'The atomic number Z equals the number of protons in the nucleus.' },
          { optionId: 'C', text: 'Valence electron', isCorrect: false },
          { optionId: 'D', text: 'Positron', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'What type of bond is formed by the transfer of electrons between a metal and a non-metal?',
        options: [
          { optionId: 'A', text: 'Ionic bond', isCorrect: true, explanation: 'Metals transfer valence electrons to non-metals, creating oppositely charged ions held by electrostatic attraction.' },
          { optionId: 'B', text: 'Non-polar covalent bond', isCorrect: false },
          { optionId: 'C', text: 'Metallic bond', isCorrect: false },
          { optionId: 'D', text: 'Hydrogen bond', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'grade_9_10',
    courseCode: 'MATH1001',
    title: 'Grade 10 Mathematics: Logarithms & Trigonometry Mock Exam',
    instructions: 'Grade 10 national exam style questions on logarithms, polynomials, and geometry.',
    assessmentType: 'mock_exam',
    timeLimitMinutes: 30,
    difficulty: 'intermediate',
    questions: [
      {
        questionText: 'What is the value of log₂(32)?',
        options: [
          { optionId: 'A', text: '4', isCorrect: false },
          { optionId: 'B', text: '5', isCorrect: true, explanation: 'Since 2⁵ = 32, log₂(32) = 5.' },
          { optionId: 'C', text: '6', isCorrect: false },
          { optionId: 'D', text: '16', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'For any angle θ, what does sin²θ + cos²θ equal?',
        options: [
          { optionId: 'A', text: '0', isCorrect: false },
          { optionId: 'B', text: '1', isCorrect: true, explanation: 'By the Pythagorean trigonometric identity, sin²θ + cos²θ = 1.' },
          { optionId: 'C', text: 'tan θ', isCorrect: false },
          { optionId: 'D', text: '2', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'If P(x) = x³ - 2x² + x - 2, what is the remainder when P(x) is divided by (x - 2)?',
        options: [
          { optionId: 'A', text: '0', isCorrect: true, explanation: 'By the Remainder Theorem, P(2) = 8 - 8 + 2 - 2 = 0.' },
          { optionId: 'B', text: '2', isCorrect: false },
          { optionId: 'C', text: '4', isCorrect: false },
          { optionId: 'D', text: '-2', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'grade_9_10',
    courseCode: 'PHYS1001',
    title: 'Grade 10 Physics: Electricity & Optics Quiz',
    instructions: 'Practice Ohm law, resistor combinations, and wave optics.',
    assessmentType: 'quiz',
    timeLimitMinutes: 25,
    difficulty: 'intermediate',
    questions: [
      {
        questionText: 'Two 4 Ω resistors are connected in series across a 16 V battery. What is the circuit current?',
        options: [
          { optionId: 'A', text: '1 A', isCorrect: false },
          { optionId: 'B', text: '2 A', isCorrect: true, explanation: 'R_total = 4 + 4 = 8 Ω; I = V / R = 16 / 8 = 2 A.' },
          { optionId: 'C', text: '4 A', isCorrect: false },
          { optionId: 'D', text: '8 A', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'What is the SI unit of electrical resistance?',
        options: [
          { optionId: 'A', text: 'Volt (V)', isCorrect: false },
          { optionId: 'B', text: 'Ampere (A)', isCorrect: false },
          { optionId: 'C', text: 'Ohm (Ω)', isCorrect: true, explanation: 'Electrical resistance is measured in Ohms (Ω).' },
          { optionId: 'D', text: 'Watt (W)', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'grade_9_10',
    courseCode: 'BIOL1001',
    title: 'Grade 10 Biology: Genetics & DNA Practice Quiz',
    instructions: 'Evaluate Mendelian crosses and DNA base-pairing rules.',
    assessmentType: 'quiz',
    timeLimitMinutes: 20,
    difficulty: 'intermediate',
    questions: [
      {
        questionText: 'In DNA, which nitrogenous base always pairs with Adenine (A)?',
        options: [
          { optionId: 'A', text: 'Cytosine (C)', isCorrect: false },
          { optionId: 'B', text: 'Guanine (G)', isCorrect: false },
          { optionId: 'C', text: 'Thymine (T)', isCorrect: true, explanation: 'In DNA double-helix base pairing, Adenine pairs with Thymine (A-T).' },
          { optionId: 'D', text: 'Uracil (U)', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'In a monohybrid cross between two heterozygous tall pea plants (Tt × Tt), what fraction of offspring are homozygous recessive (tt)?',
        options: [
          { optionId: 'A', text: '1/4 (25%)', isCorrect: true, explanation: 'The Punnett square yields 1 TT : 2 Tt : 1 tt, so 1/4 are tt.' },
          { optionId: 'B', text: '1/2 (50%)', isCorrect: false },
          { optionId: 'C', text: '3/4 (75%)', isCorrect: false },
          { optionId: 'D', text: '100%', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },

  // Remedial Quizzes
  {
    level: 'remedial',
    courseCode: 'REM-PHYS101',
    title: 'Remedial Physics: Mechanics & Thermodynamics Mock Exam',
    instructions: 'University Remedial readiness assessment on projectiles, momentum, and thermodynamics.',
    assessmentType: 'mock_exam',
    timeLimitMinutes: 30,
    difficulty: 'intermediate',
    questions: [
      {
        questionText: 'According to the First Law of Thermodynamics (ΔU = Q - W), if 400 J of heat is added to a system and it does 150 J of work, what is the change in internal energy ΔU?',
        options: [
          { optionId: 'A', text: '550 J', isCorrect: false },
          { optionId: 'B', text: '250 J', isCorrect: true, explanation: 'ΔU = Q - W = 400 J - 150 J = 250 J.' },
          { optionId: 'C', text: '-250 J', isCorrect: false },
          { optionId: 'D', text: '150 J', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'At what launch angle (neglecting air resistance) does a projectile achieve its maximum horizontal range?',
        options: [
          { optionId: 'A', text: '30°', isCorrect: false },
          { optionId: 'B', text: '45°', isCorrect: true, explanation: 'Range R = v₀²sin(2θ)/g is maximized when sin(2θ) = 1, so θ = 45°.' },
          { optionId: 'C', text: '60°', isCorrect: false },
          { optionId: 'D', text: '90°', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'remedial',
    courseCode: 'REM-CHEM101',
    title: 'Remedial Chemistry: Solutions & Equilibrium Quiz',
    instructions: 'Practice molarity, dilution, ideal gas law, and Le Chatelier shifts.',
    assessmentType: 'quiz',
    timeLimitMinutes: 25,
    difficulty: 'intermediate',
    questions: [
      {
        questionText: 'What volume of 4 M NaOH is needed to prepare 200 mL of 1 M NaOH?',
        options: [
          { optionId: 'A', text: '25 mL', isCorrect: false },
          { optionId: 'B', text: '50 mL', isCorrect: true, explanation: 'Using M₁V₁ = M₂V₂: 4 × V₁ = 1 × 200 ⇒ V₁ = 50 mL.' },
          { optionId: 'C', text: '100 mL', isCorrect: false },
          { optionId: 'D', text: '800 mL', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'How does adding a catalyst affect a reversible chemical reaction at equilibrium?',
        options: [
          { optionId: 'A', text: 'It shifts equilibrium toward products', isCorrect: false },
          { optionId: 'B', text: 'It increases Kc', isCorrect: false },
          { optionId: 'C', text: 'It speeds up both forward and reverse reactions equally without changing Kc', isCorrect: true, explanation: 'A catalyst lowers activation energy equally for forward and reverse paths, reaching equilibrium faster without shifting it.' },
          { optionId: 'D', text: 'It stops the reverse reaction', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'remedial',
    courseCode: 'REM-ECON102',
    title: 'Remedial Economics: Elasticity & GDP Quiz',
    instructions: 'Social Science Remedial practice questions in micro and macroeconomics.',
    assessmentType: 'quiz',
    timeLimitMinutes: 20,
    difficulty: 'beginner',
    questions: [
      {
        questionText: 'If the price of a good increases by 10% and quantity demanded decreases by 25%, demand is:',
        options: [
          { optionId: 'A', text: 'Inelastic', isCorrect: false },
          { optionId: 'B', text: 'Elastic (Ed = 2.5)', isCorrect: true, explanation: '|Ed| = 25% / 10% = 2.5 > 1, which is elastic.' },
          { optionId: 'C', text: 'Unit elastic', isCorrect: false },
          { optionId: 'D', text: 'Perfectly inelastic', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },

  // Freshman Quizzes
  {
    level: 'freshman',
    courseCode: 'MATH1011F',
    title: 'Freshman Mathematics: Logic, Sets & Complex Numbers Midterm',
    instructions: 'Harmonized Freshman Year 1 Mathematics practice exam.',
    assessmentType: 'midterm',
    timeLimitMinutes: 35,
    difficulty: 'intermediate',
    questions: [
      {
        questionText: 'Which statement is logically equivalent to the implication "If P then Q" (P ⇒ Q)?',
        options: [
          { optionId: 'A', text: 'Q ⇒ P (Converse)', isCorrect: false },
          { optionId: 'B', text: '¬P ⇒ ¬Q (Inverse)', isCorrect: false },
          { optionId: 'C', text: '¬Q ⇒ ¬P (Contrapositive)', isCorrect: true, explanation: 'An implication is always logically equivalent to its contrapositive ¬Q ⇒ ¬P.' },
          { optionId: 'D', text: 'P ∧ ¬Q', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'What is the modulus |3 - 4i| of the complex number z = 3 - 4i?',
        options: [
          { optionId: 'A', text: '1', isCorrect: false },
          { optionId: 'B', text: '5', isCorrect: true, explanation: '|3 - 4i| = √(3² + (-4)²) = √(9 + 16) = √25 = 5.' },
          { optionId: 'C', text: '7', isCorrect: false },
          { optionId: 'D', text: '25', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'What is the negation of the quantified statement "∀x ∈ ℝ, x + 1 > 0"?',
        options: [
          { optionId: 'A', text: '∀x ∈ ℝ, x + 1 ≤ 0', isCorrect: false },
          { optionId: 'B', text: '∃x ∈ ℝ, x + 1 ≤ 0', isCorrect: true, explanation: 'Negating ∀ flips it to ∃ and negates the predicate (> becomes ≤).' },
          { optionId: 'C', text: '∃x ∈ ℝ, x + 1 > 0', isCorrect: false },
          { optionId: 'D', text: '∀x ∈ ℝ, x + 1 < 0', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'freshman',
    courseCode: 'PHYS1011',
    title: 'Freshman General Physics: Kinematics & Fluids Quiz',
    instructions: 'Practice assessment for harmonized Freshman PHYS1011.',
    assessmentType: 'quiz',
    timeLimitMinutes: 25,
    difficulty: 'intermediate',
    questions: [
      {
        questionText: 'According to the continuity equation for incompressible fluid flow (A₁v₁ = A₂v₂), if the cross-sectional area of a pipe is halved, the fluid speed:',
        options: [
          { optionId: 'A', text: 'Is halved', isCorrect: false },
          { optionId: 'B', text: 'Doubles', isCorrect: true, explanation: 'Since A₁v₁ = A₂v₂, halving A₂ doubles the flow velocity v₂.' },
          { optionId: 'C', text: 'Remains constant', isCorrect: false },
          { optionId: 'D', text: 'Quadruples', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'If the length of a simple pendulum is quadrupled (4L), its period T:',
        options: [
          { optionId: 'A', text: 'Doubles (2T)', isCorrect: true, explanation: 'T = 2π√(L/g). Replacing L with 4L gives √4 = 2 times the original period.' },
          { optionId: 'B', text: 'Quadruples (4T)', isCorrect: false },
          { optionId: 'C', text: 'Is halved', isCorrect: false },
          { optionId: 'D', text: 'Stays the same', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'freshman',
    courseCode: 'PSYC1011',
    title: 'Freshman General Psychology: Conditioning & Memory Quiz',
    instructions: 'Assess your grasp of learning theories and memory stages in PSYC1011.',
    assessmentType: 'quiz',
    timeLimitMinutes: 20,
    difficulty: 'beginner',
    questions: [
      {
        questionText: 'In Ivan Pavlov’s classical conditioning experiment, the bell (after conditioning) became the:',
        options: [
          { optionId: 'A', text: 'Unconditioned Stimulus (UCS)', isCorrect: false },
          { optionId: 'B', text: 'Conditioned Stimulus (CS)', isCorrect: true, explanation: 'The previously neutral bell elicited salivation after pairing with food, making it the Conditioned Stimulus.' },
          { optionId: 'C', text: 'Unconditioned Response (UCR)', isCorrect: false },
          { optionId: 'D', text: 'Negative Reinforcer', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'What is the typical capacity of human Short-Term (Working) Memory according to George Miller?',
        options: [
          { optionId: 'A', text: '2 ± 1 items', isCorrect: false },
          { optionId: 'B', text: '7 ± 2 items (chunks)', isCorrect: true, explanation: 'Miller’s classic "magical number" for short-term memory capacity is 7 ± 2 chunks.' },
          { optionId: 'C', text: '50 items', isCorrect: false },
          { optionId: 'D', text: 'Unlimited', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
  {
    level: 'freshman',
    courseCode: 'EMTE1012',
    title: 'Freshman Emerging Technologies: AI, Data Science & IoT Quiz',
    instructions: 'Harmonized Freshman EMTE1012 self-test.',
    assessmentType: 'quiz',
    timeLimitMinutes: 20,
    difficulty: 'beginner',
    questions: [
      {
        questionText: 'Which type of Machine Learning trains models using labeled input-output pairs?',
        options: [
          { optionId: 'A', text: 'Unsupervised Learning', isCorrect: false },
          { optionId: 'B', text: 'Supervised Learning', isCorrect: true, explanation: 'Supervised learning maps labeled training inputs to known target labels.' },
          { optionId: 'C', text: 'Clustering', isCorrect: false },
          { optionId: 'D', text: 'Dimensionality Reduction', isCorrect: false },
        ],
        points: 10,
      },
      {
        questionText: 'Which technology overlays digital 3D objects onto the real-world physical environment in real time?',
        options: [
          { optionId: 'A', text: 'Augmented Reality (AR)', isCorrect: true, explanation: 'AR blends digital information with the user’s live physical environment.' },
          { optionId: 'B', text: 'Blockchain', isCorrect: false },
          { optionId: 'C', text: 'Batch Processing', isCorrect: false },
          { optionId: 'D', text: 'Mainframe Computing', isCorrect: false },
        ],
        points: 10,
      },
    ],
  },
];

module.exports = {
  courseUnitsByCode,
  studyGuideFiles,
  trackAssessments,
};
