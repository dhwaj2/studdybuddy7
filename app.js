/**
 * Aethera Pro v2: AI Study & Planning Suite
 * Enhanced AI Chat + 40-Quiz Progressive System
 */

// ==================== SEEDED RANDOM NUMBER GENERATOR ====================
class SeededRNG {
    constructor(seed) {
        this.seed = seed;
    }
    next() {
        this.seed = (this.seed * 1664525 + 1013904223) & 0xFFFFFFFF;
        return (this.seed >>> 0) / 0xFFFFFFFF;
    }
    nextInt(min, max) {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }
    shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = this.nextInt(0, i);
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
}

// ==================== STATE MANAGEMENT ====================
let state = {
    activePanel: 'planner',
    theme: localStorage.getItem('aethera_theme') || 'black',
    apiKey: localStorage.getItem('aethera_gemini_key') || '',
    userName: localStorage.getItem('aethera_user_name') || '',

    // Planner Chat
    plannerChatHistory: [
        { sender: 'assistant', text: 'Hello! I am your Planner AI assistant. I can help you build study routines, milestone objectives, and timetables. What are your planning goals today?' }
    ],

    // Pomodoro Timer
    timer: {
        minutes: 25, seconds: 0, initialMinutes: 25,
        isActive: false, intervalId: null, mode: 'Focus'
    },

    // Planner Lists
    todos: JSON.parse(localStorage.getItem('aethera_todos')) || [
        { text: 'Understand Cellular ATP creation mechanics', category: 'Science', completed: false },
        { text: 'Complete Taylor series practice proofs', category: 'Mathematics', completed: false }
    ],
    calendarEvents: JSON.parse(localStorage.getItem('aethera_events')) || [
        { id: 1, title: 'Deep Work: Physics prep', date: new Date().toISOString().split('T')[0], time: '10:00', tag: 'study' }
    ],

    // AI Chat Panel
    chatMode: 'general',
    chatHistory: {
        general: [{ sender: 'assistant', text: 'Hello! I am your General AI Assistant. You can ask me anything—academic explanations, writing code, or just a general chat!' }]
    },

    // Quiz state (v2 — progressive)
    quiz: {
        selectedSubject: 'Science',
        currentQuizNumber: 1,
        currentIndex: 0,
        score: 0,
        selectedAnswerIndex: null,
        answerSubmitted: false,
        timerSeconds: 45,
        timerIntervalId: null,
        questions: [],
        userAnswers: [],
        wrongAnswers: [],
        // Progress: { Science: { highestUnlocked: 1, scores: { 1: 42, 2: 38 } }, ... }
        progress: JSON.parse(localStorage.getItem('aethera_quiz_progress')) || {
            Science: { highestUnlocked: 1, scores: {} },
            Mathematics: { highestUnlocked: 1, scores: {} },
            Programming: { highestUnlocked: 1, scores: {} },
            History: { highestUnlocked: 1, scores: {} }
        }
    }
};

// ==================== QUIZ QUESTION BANKS ====================
// Each subject has question templates organized by difficulty tier (1-8)
// Tier 1-2: Beginner (Quizzes 1-10)
// Tier 3-4: Intermediate (Quizzes 11-20)
// Tier 5-6: Advanced (Quizzes 21-30)
// Tier 7-8: Expert/Mastery (Quizzes 31-40)

const QUIZ_BANKS = {
    Science: {
        1: [
            { t: "What is the chemical symbol for water?", o: ["H2O", "CO2", "NaCl", "O2"], c: 0, k: "Chemical Formulas", e: "Water is composed of two hydrogen atoms and one oxygen atom: H2O." },
            { t: "Which planet is closest to the Sun?", o: ["Venus", "Mercury", "Mars", "Earth"], c: 1, k: "Solar System", e: "Mercury orbits nearest to the Sun at about 58 million km." },
            { t: "What gas do plants absorb from the atmosphere?", o: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Helium"], c: 2, k: "Photosynthesis Basics", e: "Plants absorb CO2 and use it with water and sunlight to make glucose." },
            { t: "How many bones are in the adult human body?", o: ["186", "206", "256", "306"], c: 1, k: "Human Anatomy", e: "An adult human skeleton has 206 bones." },
            { t: "What is the boiling point of water at sea level in Celsius?", o: ["90°C", "100°C", "110°C", "212°C"], c: 1, k: "States of Matter", e: "Water boils at 100°C (212°F) at standard atmospheric pressure." },
            { t: "Which organ pumps blood through the human body?", o: ["Brain", "Lungs", "Heart", "Liver"], c: 2, k: "Circulatory System", e: "The heart pumps oxygenated blood through arteries to the body." },
            { t: "What force keeps us on the ground?", o: ["Magnetism", "Friction", "Gravity", "Tension"], c: 2, k: "Forces", e: "Gravity is the force that attracts objects toward the center of the Earth." },
            { t: "What is the chemical symbol for gold?", o: ["Go", "Gd", "Au", "Ag"], c: 2, k: "Periodic Table Elements", e: "Gold's symbol Au comes from the Latin word 'aurum'." },
            { t: "Which part of the plant conducts photosynthesis?", o: ["Root", "Stem", "Leaf", "Flower"], c: 2, k: "Plant Biology", e: "Leaves contain chloroplasts with chlorophyll for photosynthesis." },
            { t: "What is the speed of light approximately?", o: ["300,000 m/s", "300,000 km/s", "3,000 km/s", "30,000 km/s"], c: 1, k: "Electromagnetic Spectrum", e: "Light travels at approximately 300,000 km/s (3 × 10^8 m/s) in a vacuum." },
            { t: "What type of animal is a frog?", o: ["Reptile", "Mammal", "Amphibian", "Fish"], c: 2, k: "Animal Classification", e: "Frogs are amphibians — they live both in water and on land." },
            { t: "What is the largest organ in the human body?", o: ["Heart", "Liver", "Skin", "Brain"], c: 2, k: "Human Anatomy", e: "The skin is the largest organ, covering about 2 square meters in adults." },
            { t: "Which gas makes up most of Earth's atmosphere?", o: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"], c: 2, k: "Atmospheric Science", e: "Nitrogen makes up about 78% of Earth's atmosphere." },
            { t: "What is the freezing point of water in Celsius?", o: ["-10°C", "0°C", "10°C", "32°C"], c: 1, k: "States of Matter", e: "Water freezes at 0°C (32°F) under standard conditions." },
            { t: "Which vitamin is produced when skin is exposed to sunlight?", o: ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"], c: 3, k: "Human Nutrition", e: "UV radiation triggers Vitamin D synthesis in the skin." },
            { t: "What is the center of an atom called?", o: ["Electron cloud", "Nucleus", "Shell", "Orbital"], c: 1, k: "Atomic Structure", e: "The nucleus contains protons and neutrons at the atom's center." },
            { t: "How many legs does an insect have?", o: ["4", "6", "8", "10"], c: 1, k: "Animal Classification", e: "All insects have exactly 6 legs." },
            { t: "What is the chemical formula for table salt?", o: ["NaCl", "KCl", "CaCl2", "NaOH"], c: 0, k: "Chemical Compounds", e: "Table salt is sodium chloride, formed from sodium and chlorine ions." },
            { t: "Which planet is known as the Red Planet?", o: ["Jupiter", "Saturn", "Mars", "Venus"], c: 2, k: "Solar System", e: "Mars appears red due to iron oxide (rust) on its surface." },
            { t: "What is the main function of red blood cells?", o: ["Fight infections", "Carry oxygen", "Clot blood", "Produce hormones"], c: 1, k: "Blood Biology", e: "Red blood cells contain hemoglobin which carries oxygen from lungs to tissues." },
            { t: "Which scientist is credited with the theory of general relativity?", o: ["Newton", "Einstein", "Hawking", "Bohr"], c: 1, k: "Physics History", e: "Albert Einstein published the theory of general relativity in 1915." },
            { t: "What is the powerhouse of the cell?", o: ["Nucleus", "Ribosome", "Mitochondria", "Golgi Body"], c: 2, k: "Cell Biology", e: "Mitochondria produce ATP, the cell's energy currency." },
            { t: "What type of rock is formed from cooled lava?", o: ["Sedimentary", "Metamorphic", "Igneous", "Mineral"], c: 2, k: "Geology", e: "Igneous rock forms when molten magma or lava cools and solidifies." },
            { t: "What does DNA stand for?", o: ["Deoxyribose Nucleic Acid", "Deoxyribonucleic Acid", "Dinitrogen Acid", "Dynamic Nuclear Acid"], c: 1, k: "Genetics", e: "DNA = Deoxyribonucleic Acid, the molecule carrying genetic instructions." },
            { t: "Which element has the atomic number 1?", o: ["Helium", "Hydrogen", "Lithium", "Carbon"], c: 1, k: "Periodic Table", e: "Hydrogen has 1 proton, giving it atomic number 1." },
            { t: "How many chambers does the human heart have?", o: ["2", "3", "4", "5"], c: 2, k: "Circulatory System", e: "The heart has 4 chambers: 2 atria and 2 ventricles." },
            { t: "What is the process by which liquid water becomes water vapor?", o: ["Condensation", "Evaporation", "Sublimation", "Freezing"], c: 1, k: "Water Cycle", e: "Evaporation is the process where liquid water changes to water vapor." },
            { t: "Which metal is liquid at room temperature?", o: ["Lead", "Mercury", "Iron", "Copper"], c: 1, k: "Properties of Metals", e: "Mercury (Hg) is the only metal that is liquid at room temperature." },
            { t: "What is the SI unit of force?", o: ["Joule", "Watt", "Newton", "Pascal"], c: 2, k: "Physics Units", e: "The Newton (N) is the SI unit of force: 1 N = 1 kg⋅m/s²." },
            { t: "What is the primary source of energy for Earth?", o: ["Moon", "Volcanoes", "Sun", "Wind"], c: 2, k: "Earth Science", e: "The Sun provides nearly all of Earth's energy through solar radiation." },
            { t: "Which blood type is known as the universal donor?", o: ["A", "B", "AB", "O"], c: 3, k: "Blood Types", e: "Type O negative can be given to any blood type in emergencies." },
            { t: "What type of energy is stored in food?", o: ["Kinetic", "Chemical", "Thermal", "Nuclear"], c: 1, k: "Energy Types", e: "Food stores chemical energy in the bonds of molecules like glucose." },
            { t: "Which layer of Earth's atmosphere do we live in?", o: ["Stratosphere", "Mesosphere", "Troposphere", "Thermosphere"], c: 2, k: "Atmospheric Layers", e: "The troposphere extends from the surface to about 12 km altitude." },
            { t: "What is the chemical symbol for oxygen?", o: ["O", "Ox", "O2", "On"], c: 0, k: "Elements", e: "Oxygen's symbol is O. O2 refers to the diatomic molecule." },
            { t: "Which sense is controlled by the cochlea?", o: ["Sight", "Smell", "Hearing", "Touch"], c: 2, k: "Human Senses", e: "The cochlea is a spiral-shaped organ in the inner ear for hearing." },
            { t: "What is the process of cell division called?", o: ["Osmosis", "Mitosis", "Photosynthesis", "Diffusion"], c: 1, k: "Cell Division", e: "Mitosis produces two identical daughter cells from one parent cell." },
            { t: "Which organ filters blood and produces urine?", o: ["Liver", "Kidney", "Spleen", "Pancreas"], c: 1, k: "Excretory System", e: "Kidneys filter waste from blood and produce urine." },
            { t: "What is the hardest natural substance on Earth?", o: ["Gold", "Iron", "Diamond", "Quartz"], c: 2, k: "Materials Science", e: "Diamond rates 10 on the Mohs hardness scale — the maximum." },
            { t: "What is the formula for calculating speed?", o: ["Speed = Distance × Time", "Speed = Distance / Time", "Speed = Time / Distance", "Speed = Force × Mass"], c: 1, k: "Motion", e: "Speed = Distance ÷ Time. It measures how fast an object moves." },
            { t: "Which gas is needed for combustion?", o: ["Nitrogen", "Hydrogen", "Carbon Dioxide", "Oxygen"], c: 3, k: "Chemical Reactions", e: "Oxygen is essential for combustion (burning) reactions." },
            { t: "What are the building blocks of proteins?", o: ["Fatty acids", "Amino acids", "Nucleotides", "Monosaccharides"], c: 1, k: "Biochemistry", e: "Proteins are made of chains of amino acids linked by peptide bonds." },
            { t: "How many chromosomes do humans have?", o: ["23", "46", "48", "44"], c: 1, k: "Genetics", e: "Humans have 46 chromosomes (23 pairs) in each somatic cell." },
            { t: "What type of wave is sound?", o: ["Transverse", "Electromagnetic", "Longitudinal", "Surface"], c: 2, k: "Waves", e: "Sound waves are longitudinal — particles vibrate parallel to wave direction." },
            { t: "Which planet has the most moons?", o: ["Jupiter", "Saturn", "Uranus", "Neptune"], c: 1, k: "Solar System", e: "Saturn has the most confirmed moons, surpassing Jupiter." },
            { t: "What is the pH of pure water?", o: ["5", "7", "9", "14"], c: 1, k: "Acids and Bases", e: "Pure water is neutral with a pH of 7." },
            { t: "What is the function of white blood cells?", o: ["Carry oxygen", "Fight infections", "Clot blood", "Transport nutrients"], c: 1, k: "Immune System", e: "White blood cells (leukocytes) defend the body against pathogens." },
            { t: "Which scientist discovered penicillin?", o: ["Pasteur", "Fleming", "Jenner", "Koch"], c: 1, k: "Medical History", e: "Alexander Fleming discovered penicillin in 1928." },
            { t: "What is the smallest unit of life?", o: ["Atom", "Molecule", "Cell", "Organ"], c: 2, k: "Cell Biology", e: "The cell is the basic structural and functional unit of all living organisms." },
            { t: "Which planet is the largest in our solar system?", o: ["Saturn", "Jupiter", "Neptune", "Uranus"], c: 1, k: "Solar System", e: "Jupiter is the largest planet with a diameter of about 139,820 km." },
            { t: "What is the main component of natural gas?", o: ["Ethane", "Propane", "Methane", "Butane"], c: 2, k: "Chemistry", e: "Methane (CH4) makes up about 70-90% of natural gas." },
            { t: "What does a barometer measure?", o: ["Temperature", "Humidity", "Atmospheric pressure", "Wind speed"], c: 2, k: "Weather Instruments", e: "A barometer measures atmospheric (air) pressure." },
            { t: "Which vitamin prevents scurvy?", o: ["Vitamin A", "Vitamin B", "Vitamin C", "Vitamin K"], c: 2, k: "Nutrition", e: "Vitamin C (ascorbic acid) deficiency causes scurvy." },
            { t: "What is Newton's First Law also called?", o: ["Law of Acceleration", "Law of Inertia", "Law of Reaction", "Law of Gravity"], c: 1, k: "Classical Mechanics", e: "The First Law is the Law of Inertia — objects resist changes in motion." },
            { t: "Which part of the brain controls balance?", o: ["Cerebrum", "Cerebellum", "Medulla", "Hypothalamus"], c: 1, k: "Neuroscience", e: "The cerebellum coordinates voluntary movements and balance." },
            { t: "What is the most abundant element in the universe?", o: ["Oxygen", "Carbon", "Helium", "Hydrogen"], c: 3, k: "Cosmochemistry", e: "Hydrogen makes up about 75% of all normal matter by mass." },
            { t: "What type of bond involves sharing electrons?", o: ["Ionic", "Covalent", "Metallic", "Hydrogen"], c: 1, k: "Chemical Bonding", e: "Covalent bonds form when atoms share electron pairs." },
            { t: "What is the unit of electrical resistance?", o: ["Ampere", "Volt", "Ohm", "Watt"], c: 2, k: "Electricity", e: "Resistance is measured in Ohms (Ω), named after Georg Ohm." },
            { t: "Which organ produces insulin?", o: ["Liver", "Kidney", "Pancreas", "Thyroid"], c: 2, k: "Endocrine System", e: "The pancreas produces insulin to regulate blood sugar levels." },
            { t: "What is the study of fossils called?", o: ["Archaeology", "Paleontology", "Geology", "Biology"], c: 1, k: "Earth Sciences", e: "Paleontology studies prehistoric life through fossil evidence." },
            { t: "How long does it take Earth to orbit the Sun?", o: ["24 hours", "30 days", "365.25 days", "365 days"], c: 2, k: "Astronomy", e: "Earth takes approximately 365.25 days to complete one orbit around the Sun." },
            { t: "What color does litmus paper turn in an acid?", o: ["Blue", "Green", "Red", "Yellow"], c: 2, k: "Acids and Bases", e: "Blue litmus paper turns red in the presence of an acid (pH < 7)." },
            { t: "Which structure in the cell contains genetic material?", o: ["Cytoplasm", "Cell membrane", "Nucleus", "Ribosome"], c: 2, k: "Cell Structure", e: "The nucleus houses DNA organized into chromosomes." },
            { t: "What causes tides on Earth?", o: ["Wind", "Earth's rotation", "Moon's gravitational pull", "Sun's heat"], c: 2, k: "Oceanography", e: "Tides are primarily caused by the gravitational pull of the Moon." },
            { t: "What is the SI unit of energy?", o: ["Newton", "Watt", "Joule", "Pascal"], c: 2, k: "Physics Units", e: "The Joule (J) is the SI unit of energy: 1 J = 1 N⋅m." },
            { t: "Which gas is used in neon signs?", o: ["Helium", "Argon", "Neon", "Xenon"], c: 2, k: "Noble Gases", e: "Neon gas glows bright red-orange when electrically charged in sealed tubes." },
        ],
        2: [
            { t: "What is the role of ribosomes in a cell?", o: ["Energy production", "Protein synthesis", "Cell division", "Waste removal"], c: 1, k: "Cell Organelles", e: "Ribosomes translate mRNA into amino acid chains to build proteins." },
            { t: "What is the difference between an element and a compound?", o: ["Elements have more atoms", "Compounds contain only one type of atom", "Elements contain one type of atom, compounds contain two or more", "There is no difference"], c: 2, k: "Chemistry Basics", e: "Elements are pure substances with one atom type; compounds combine two or more elements chemically." },
            { t: "What is the acceleration due to gravity on Earth?", o: ["8.9 m/s²", "9.8 m/s²", "10.8 m/s²", "11.2 m/s²"], c: 1, k: "Gravitational Mechanics", e: "Gravitational acceleration on Earth's surface is approximately 9.8 m/s²." },
            { t: "Which type of radiation has the shortest wavelength?", o: ["Radio waves", "Infrared", "Visible light", "Gamma rays"], c: 3, k: "EM Spectrum", e: "Gamma rays have the shortest wavelength and highest energy in the EM spectrum." },
            { t: "What is the function of the ozone layer?", o: ["Traps heat", "Blocks UV radiation", "Produces oxygen", "Reflects radio waves"], c: 1, k: "Atmospheric Chemistry", e: "The ozone layer absorbs most of the Sun's harmful ultraviolet radiation." },
            { t: "What happens during an exothermic reaction?", o: ["Heat is absorbed", "Heat is released", "No energy change", "Light is absorbed"], c: 1, k: "Thermochemistry", e: "Exothermic reactions release energy as heat to the surroundings." },
            { t: "What is the relationship between wavelength and frequency?", o: ["Directly proportional", "Inversely proportional", "No relationship", "Exponentially proportional"], c: 1, k: "Wave Physics", e: "Wavelength and frequency are inversely proportional: as one increases, the other decreases (c = λf)." },
            { t: "Which organelle is responsible for photosynthesis?", o: ["Mitochondria", "Chloroplast", "Nucleus", "Vacuole"], c: 1, k: "Plant Cell Biology", e: "Chloroplasts contain chlorophyll and carry out photosynthesis in plant cells." },
            { t: "What is an isotope?", o: ["Same element with different electrons", "Same element with different neutrons", "Different element with same mass", "Same compound in different states"], c: 1, k: "Nuclear Chemistry", e: "Isotopes are atoms of the same element with different numbers of neutrons." },
            { t: "What is the difference between mitosis and meiosis?", o: ["Mitosis produces 4 cells", "Meiosis produces identical cells", "Mitosis produces 2 identical cells, meiosis produces 4 unique cells", "They are the same process"], c: 2, k: "Cell Division", e: "Mitosis creates 2 genetically identical cells; meiosis creates 4 genetically diverse gametes." },
            { t: "What is Ohm's Law?", o: ["V = IR", "F = ma", "E = mc²", "P = IV"], c: 0, k: "Electricity", e: "Ohm's Law: Voltage = Current × Resistance (V = IR)." },
            { t: "Which type of muscle is found in the heart?", o: ["Skeletal", "Smooth", "Cardiac", "Voluntary"], c: 2, k: "Muscular System", e: "Cardiac muscle is specialized involuntary muscle found only in the heart." },
            { t: "What is the law of conservation of energy?", o: ["Energy can be created", "Energy can be destroyed", "Energy can only change form, never created or destroyed", "Energy always decreases"], c: 2, k: "Thermodynamics", e: "Energy cannot be created or destroyed, only transformed from one form to another." },
            { t: "What is the function of the cell membrane?", o: ["Stores genetic info", "Produces energy", "Controls what enters and exits the cell", "Builds proteins"], c: 2, k: "Cell Biology", e: "The cell membrane is a selective barrier controlling substance transport in/out of the cell." },
            { t: "Which particle has a negative charge?", o: ["Proton", "Neutron", "Electron", "Photon"], c: 2, k: "Atomic Structure", e: "Electrons carry a negative charge of -1.6 × 10^-19 coulombs." },
            { t: "What is the difference between speed and velocity?", o: ["They are the same", "Speed has direction, velocity doesn't", "Velocity has direction, speed doesn't", "Speed is always faster"], c: 2, k: "Kinematics", e: "Speed is scalar (magnitude only); velocity is a vector (magnitude + direction)." },
            { t: "What is the function of stomata in leaves?", o: ["Absorb water", "Gas exchange (CO2 in, O2 out)", "Produce chlorophyll", "Store food"], c: 1, k: "Plant Physiology", e: "Stomata are pores on leaves that allow gas exchange and regulate water loss." },
            { t: "What is a catalyst?", o: ["A substance consumed in reaction", "A substance that slows reactions", "A substance that speeds reactions without being consumed", "A type of element"], c: 2, k: "Chemical Kinetics", e: "Catalysts lower activation energy to speed up reactions without being consumed." },
            { t: "What is the structural difference between DNA and RNA?", o: ["DNA is single-stranded", "RNA has deoxyribose sugar", "DNA has thymine, RNA has uracil", "They are identical"], c: 2, k: "Molecular Biology", e: "DNA uses thymine; RNA uses uracil. DNA is double-stranded; RNA is single-stranded." },
            { t: "What is the formula for kinetic energy?", o: ["KE = mgh", "KE = ½mv²", "KE = Fd", "KE = mc²"], c: 1, k: "Energy", e: "Kinetic energy = ½ × mass × velocity squared." },
            { t: "What is the largest cell in the human body?", o: ["Red blood cell", "Neuron", "Ovum (egg cell)", "Muscle fiber"], c: 2, k: "Human Biology", e: "The ovum (egg cell) is the largest human cell, visible to the naked eye." },
            { t: "What does the law of reflection state?", o: ["Angle of incidence > angle of reflection", "Angle of incidence = angle of reflection", "Light always reflects at 45°", "Reflection doesn't follow a law"], c: 1, k: "Optics", e: "The angle of incidence equals the angle of reflection, measured from the normal." },
            { t: "What is the difference between a physical and chemical change?", o: ["Physical changes are permanent", "Chemical changes create new substances", "Physical changes create new substances", "There is no difference"], c: 1, k: "Chemistry", e: "Chemical changes produce new substances with different properties; physical changes don't." },
            { t: "Which electromagnetic wave is used in medical X-ray imaging?", o: ["Microwaves", "UV rays", "X-rays", "Radio waves"], c: 2, k: "Medical Physics", e: "X-rays can penetrate soft tissue but are absorbed by dense materials like bone." },
            { t: "What is the function of hemoglobin?", o: ["Digest food", "Transport oxygen in blood", "Fight infections", "Produce hormones"], c: 1, k: "Biochemistry", e: "Hemoglobin is a protein in red blood cells that binds and carries oxygen." },
            { t: "What is Charles's Law?", o: ["Volume ∝ Pressure at constant T", "Volume ∝ Temperature at constant P", "Pressure ∝ Temperature at constant V", "PV = nRT"], c: 1, k: "Gas Laws", e: "Charles's Law: At constant pressure, volume is directly proportional to temperature." },
            { t: "What is the role of enzymes in biological reactions?", o: ["They provide energy", "They slow down reactions", "They act as biological catalysts", "They store information"], c: 2, k: "Biochemistry", e: "Enzymes are biological catalysts that speed up metabolic reactions." },
            { t: "Which subatomic particle determines the chemical properties of an atom?", o: ["Proton", "Neutron", "Electron", "Quark"], c: 2, k: "Atomic Theory", e: "Electrons in the outer shell determine how atoms bond and react chemically." },
            { t: "What is the relationship between force, mass, and acceleration?", o: ["F = m/a", "F = ma", "F = m + a", "a = Fm"], c: 1, k: "Newton's Second Law", e: "Newton's Second Law: Force = mass × acceleration (F = ma)." },
            { t: "What is osmosis?", o: ["Movement of solute across a membrane", "Movement of water across a semipermeable membrane", "Active transport of ions", "Diffusion of gases"], c: 1, k: "Cell Transport", e: "Osmosis is the movement of water molecules through a semipermeable membrane from low to high solute concentration." },
            { t: "What is the difference between renewable and non-renewable energy?", o: ["Renewable is cheaper", "Non-renewable can be replenished", "Renewable sources replenish naturally, non-renewable do not", "They are the same"], c: 2, k: "Energy Resources", e: "Renewable energy (solar, wind) regenerates naturally; non-renewable (fossil fuels) has finite supply." },
            { t: "What is the function of the liver?", o: ["Pump blood", "Filter air", "Detoxify blood and produce bile", "Store urine"], c: 2, k: "Digestive System", e: "The liver detoxifies chemicals, metabolizes drugs, and produces bile for digestion." },
            { t: "What is the Doppler Effect?", o: ["Change in light intensity", "Change in wave frequency due to relative motion", "Bending of waves around obstacles", "Reflection of sound"], c: 1, k: "Wave Physics", e: "The Doppler Effect is the change in frequency or wavelength of a wave for an observer moving relative to the source." },
            { t: "What is the primary function of the large intestine?", o: ["Digest proteins", "Absorb nutrients", "Absorb water and form feces", "Produce enzymes"], c: 2, k: "Digestive System", e: "The large intestine absorbs water and electrolytes from remaining indigestible food matter." },
            { t: "What is the principle of superposition in waves?", o: ["Waves cancel each other", "Waves always amplify", "Overlapping waves combine their displacements", "Waves cannot overlap"], c: 2, k: "Wave Interference", e: "When waves overlap, the resultant displacement is the sum of individual displacements." },
            { t: "What is the difference between arteries and veins?", o: ["Veins carry oxygenated blood", "Arteries carry blood away from the heart", "Arteries carry blood to the heart", "They are the same"], c: 1, k: "Cardiovascular System", e: "Arteries carry blood away from the heart; veins carry blood toward the heart." },
            { t: "What is the greenhouse effect?", o: ["Plants growing in greenhouses", "Gases trapping heat in Earth's atmosphere", "Ozone depletion", "Ocean acidification"], c: 1, k: "Climate Science", e: "Greenhouse gases (CO2, CH4, H2O vapor) trap infrared radiation, warming Earth's surface." },
            { t: "What is the function of platelets?", o: ["Carry oxygen", "Fight infection", "Blood clotting", "Produce antibodies"], c: 2, k: "Hematology", e: "Platelets (thrombocytes) are cell fragments that help form blood clots to stop bleeding." },
            { t: "What is an alloy?", o: ["A pure metal", "A mixture of two or more metals", "A non-metal compound", "A noble gas"], c: 1, k: "Materials Science", e: "An alloy is a mixture of metals (e.g., steel = iron + carbon, bronze = copper + tin)." },
            { t: "What is the equation for photosynthesis?", o: ["6O2 + C6H12O6 → 6CO2 + 6H2O", "6CO2 + 6H2O → C6H12O6 + 6O2", "C6H12O6 → 6CO2 + 6H2O + ATP", "6CO2 + 6O2 → C6H12O6 + 6H2O"], c: 1, k: "Biochemistry", e: "6CO2 + 6H2O + light energy → C6H12O6 + 6O2." },
            { t: "What is static electricity?", o: ["Moving charges in a circuit", "Buildup of electric charges on a surface", "Magnetic field generation", "Current in a wire"], c: 1, k: "Electrostatics", e: "Static electricity is the accumulation of excess electric charges on the surface of an object." },
            { t: "Which part of the eye adjusts to control the amount of light entering?", o: ["Cornea", "Retina", "Iris", "Lens"], c: 2, k: "Human Eye", e: "The iris contracts and expands to control pupil size and regulate light entry." },
            { t: "What is the difference between a mixture and a compound?", o: ["Mixtures are chemically bonded", "Compounds can be separated physically", "Mixtures can be separated physically, compounds cannot", "They are the same"], c: 2, k: "Chemistry", e: "Mixtures can be separated by physical means; compounds require chemical reactions to separate." },
            { t: "What is potential energy?", o: ["Energy of motion", "Stored energy due to position or state", "Heat energy", "Sound energy"], c: 1, k: "Energy", e: "Potential energy is energy stored in an object due to its position, state, or configuration." },
            { t: "What is the function of the alveoli in lungs?", o: ["Filter air", "Produce mucus", "Gas exchange (O2 in, CO2 out)", "Warm incoming air"], c: 2, k: "Respiratory System", e: "Alveoli are tiny air sacs where oxygen and carbon dioxide are exchanged with blood." },
            { t: "What is the valence of carbon?", o: ["2", "3", "4", "6"], c: 2, k: "Chemical Bonding", e: "Carbon has 4 valence electrons and can form 4 covalent bonds." },
            { t: "What happens to energy in a food chain at each trophic level?", o: ["It increases", "About 10% is passed on, 90% is lost as heat", "100% is transferred", "It is created"], c: 1, k: "Ecology", e: "Only about 10% of energy is passed to the next trophic level; the rest is lost as heat." },
            { t: "What is refraction?", o: ["Bouncing of light off a surface", "Bending of light as it passes between media", "Splitting of white light into colors", "Absorption of light"], c: 1, k: "Optics", e: "Refraction is the bending of light when it passes from one medium to another of different density." },
            { t: "What is a polymer?", o: ["A single molecule", "A large molecule made of repeating subunits", "A type of element", "An ionic compound"], c: 1, k: "Organic Chemistry", e: "Polymers are large molecules composed of many repeated subunits (monomers). E.g., DNA, plastics." },
            { t: "What is the nervous system responsible for?", o: ["Transporting blood", "Digesting food", "Sending electrical signals for coordination", "Filtering waste"], c: 2, k: "Neuroscience", e: "The nervous system transmits electrical impulses for sensation, movement, and body regulation." },
            { t: "What is the chemical formula for glucose?", o: ["C6H12O6", "C12H22O11", "CH4", "C2H5OH"], c: 0, k: "Biochemistry", e: "Glucose (C6H12O6) is a simple sugar and primary energy source for cells." },
            { t: "What is the difference between conduction, convection, and radiation?", o: ["They are the same", "Conduction is through solids, convection through fluids, radiation through electromagnetic waves", "All require a medium", "Only radiation requires a medium"], c: 1, k: "Heat Transfer", e: "Conduction: direct contact. Convection: fluid movement. Radiation: electromagnetic waves (no medium needed)." },
            { t: "What determines the period of a pendulum?", o: ["Mass of the bob", "Amplitude of swing", "Length of the string and gravity", "Color of the bob"], c: 2, k: "Oscillations", e: "The period of a simple pendulum depends on its length and gravitational acceleration: T = 2π√(L/g)." },
            { t: "What is natural selection?", o: ["Humans choosing traits", "Random mutation only", "Organisms with favorable traits survive and reproduce more", "All organisms survive equally"], c: 2, k: "Evolution", e: "Natural selection: organisms better adapted to their environment tend to survive and produce more offspring." },
            { t: "What is the universal gas law equation?", o: ["PV = nRT", "F = ma", "E = hf", "V = IR"], c: 0, k: "Gas Laws", e: "The ideal gas law PV = nRT relates pressure, volume, amount, and temperature of a gas." },
            { t: "What is a vector quantity?", o: ["Has magnitude only", "Has direction only", "Has both magnitude and direction", "Has neither"], c: 2, k: "Vectors", e: "Vector quantities have both magnitude and direction (e.g., velocity, force, displacement)." },
            { t: "What is the role of transfer RNA (tRNA)?", o: ["Carries genetic code", "Carries amino acids to ribosome during translation", "Replicates DNA", "Produces enzymes"], c: 1, k: "Molecular Biology", e: "tRNA carries specific amino acids to the ribosome, matching anticodons to mRNA codons." },
            { t: "What is the electromagnetic spectrum in order of increasing frequency?", o: ["Gamma, X-ray, UV, Visible, IR, Microwave, Radio", "Radio, Microwave, IR, Visible, UV, X-ray, Gamma", "Visible, UV, IR, Radio, Microwave, X-ray, Gamma", "Radio, Visible, UV, IR, X-ray, Microwave, Gamma"], c: 1, k: "EM Spectrum", e: "From lowest to highest frequency: Radio → Microwave → IR → Visible → UV → X-ray → Gamma." },
            { t: "What is the role of the Golgi apparatus?", o: ["Energy production", "Protein packaging and transport", "DNA replication", "Cell division"], c: 1, k: "Cell Organelles", e: "The Golgi apparatus modifies, packages, and ships proteins and lipids to their destinations." },
            { t: "What is the principle of conservation of momentum?", o: ["Momentum always increases", "Momentum is created in collisions", "Total momentum remains constant in a closed system", "Momentum only applies to large objects"], c: 2, k: "Classical Mechanics", e: "In a closed system with no external forces, total momentum before = total momentum after a collision." },
            { t: "What is the function of the lymphatic system?", o: ["Produce red blood cells", "Transport oxygen", "Drain excess fluid and support immune defense", "Digest proteins"], c: 2, k: "Human Biology", e: "The lymphatic system returns excess tissue fluid to blood and houses immune cells." },
            { t: "What is the difference between series and parallel circuits?", o: ["Series has one path; parallel has multiple paths for current", "Parallel has one path for current", "Series has higher voltage", "They function identically"], c: 0, k: "Circuit Design", e: "Series: single current path, same current through all components. Parallel: multiple paths, same voltage across branches." },
            { t: "What are the three states of matter?", o: ["Solid, liquid, gas", "Solid, liquid, plasma", "Gas, plasma, liquid", "Solid, vapor, condensate"], c: 0, k: "States of Matter", e: "The three common states are solid (fixed shape), liquid (fixed volume), and gas (no fixed shape/volume)." },
        ],
        3: [
            { t: "What is the Heisenberg Uncertainty Principle?", o: ["Energy is always conserved", "Position and momentum cannot both be precisely known simultaneously", "Electrons orbit in fixed paths", "All particles have the same energy"], c: 1, k: "Quantum Mechanics", e: "The product of uncertainties in position and momentum is ≥ ħ/2." },
            { t: "What is the difference between an acid and a base?", o: ["Acids donate protons (H+), bases accept protons", "Bases donate protons", "Acids accept electrons", "They are the same"], c: 0, k: "Acid-Base Chemistry", e: "Brønsted-Lowry: acids are proton donors, bases are proton acceptors." },
            { t: "Explain the photoelectric effect.", o: ["Light bends around obstacles", "Light ejects electrons from a metal surface above threshold frequency", "Light splits into colors", "Light is absorbed by glass"], c: 1, k: "Quantum Physics", e: "Photons with sufficient energy eject electrons from metal surfaces. Einstein explained this using quantum theory." },
            { t: "What is the strong nuclear force?", o: ["Electromagnetic attraction", "Force binding quarks inside hadrons via gluons", "Gravity at atomic scale", "Electron-proton attraction"], c: 1, k: "Particle Physics", e: "The strong force holds quarks together in protons/neutrons, mediated by gluon exchange." },
            { t: "What is the electron configuration of Carbon (Z=6)?", o: ["1s² 2s² 2p²", "1s² 2s² 2p⁴", "1s² 2s¹ 2p³", "1s² 2p⁴"], c: 0, k: "Electron Configuration", e: "Carbon: 1s² 2s² 2p² — 6 electrons filling lowest energy levels first." },
            { t: "What is activation energy?", o: ["Energy released in a reaction", "Minimum energy needed to start a reaction", "Energy stored in products", "Energy of the catalyst"], c: 1, k: "Chemical Kinetics", e: "Activation energy is the energy barrier reactants must overcome to form products." },
            { t: "What is the Krebs cycle?", o: ["Part of photosynthesis", "Anaerobic respiration pathway", "Series of reactions in mitochondria that produces CO2, NADH, and FADH2", "Protein synthesis cycle"], c: 2, k: "Cellular Respiration", e: "The Krebs cycle occurs in the mitochondrial matrix, oxidizing acetyl-CoA to produce electron carriers." },
            { t: "What is electromagnetic induction?", o: ["Creating static charge", "Generating current by changing magnetic flux through a conductor", "Charging a battery", "Magnetizing iron"], c: 1, k: "Electromagnetism", e: "Faraday's law: a changing magnetic field induces an electromotive force (EMF) in a conductor." },
            { t: "What is the role of mRNA in protein synthesis?", o: ["Carries amino acids", "Copies DNA code and carries it to ribosomes for translation", "Catalyzes reactions", "Forms the ribosome structure"], c: 1, k: "Gene Expression", e: "mRNA is transcribed from DNA and carries the genetic code to ribosomes for protein translation." },
            { t: "What is Le Chatelier's Principle?", o: ["Reactions always go forward", "A system at equilibrium shifts to counteract any imposed change", "All reactions reach completion", "Catalysts shift equilibrium"], c: 1, k: "Chemical Equilibrium", e: "When a stress is applied to a system at equilibrium, it shifts to partially counteract the change." },
            { t: "What is the difference between diffusion and active transport?", o: ["Diffusion requires energy", "Active transport moves molecules from low to high concentration using energy", "Active transport doesn't require ATP", "They are the same"], c: 1, k: "Cell Transport", e: "Diffusion is passive (high→low concentration); active transport uses ATP to move molecules against gradient." },
            { t: "What is specific heat capacity?", o: ["Temperature at which a substance melts", "Energy needed to raise 1 kg by 1°C", "Maximum heat a substance can store", "Rate of heat transfer"], c: 1, k: "Thermodynamics", e: "Specific heat capacity (c) is the energy required to raise the temperature of 1 kg of a substance by 1°C." },
            { t: "What is the electron transport chain?", o: ["A series of proteins transferring electrons to produce ATP via oxidative phosphorylation", "A DNA replication mechanism", "A type of chemical bond", "Electron sharing in covalent bonds"], c: 0, k: "Cellular Respiration", e: "The ETC uses electrons from NADH/FADH2 to pump protons, driving ATP synthase to produce ~34 ATP." },
            { t: "What is the difference between endothermic and exothermic reactions?", o: ["Endothermic releases heat", "Exothermic absorbs heat", "Endothermic absorbs heat, exothermic releases heat", "They both release heat"], c: 2, k: "Thermochemistry", e: "Endothermic: absorbs energy (ΔH > 0). Exothermic: releases energy (ΔH < 0)." },
            { t: "What is Hardy-Weinberg equilibrium?", o: ["A state where allele frequencies remain constant in a population if no evolution occurs", "When all organisms are equally fit", "When mutation rate equals selection", "Maximum population size"], c: 0, k: "Population Genetics", e: "Hardy-Weinberg: allele frequencies stay constant with no selection, mutation, migration, drift, or non-random mating." },
            { t: "What is Coulomb's Law?", o: ["F = G(m1m2)/r²", "F = k(q1q2)/r²", "V = IR", "E = hf"], c: 1, k: "Electrostatics", e: "Coulomb's Law: the force between charges is proportional to their product and inversely proportional to distance squared." },
            { t: "What is the central dogma of molecular biology?", o: ["Protein → RNA → DNA", "DNA → RNA → Protein", "RNA → DNA → Protein", "DNA → Protein → RNA"], c: 1, k: "Molecular Biology", e: "The central dogma: genetic information flows from DNA → RNA (transcription) → Protein (translation)." },
            { t: "What is the Doppler redshift?", o: ["Light becomes brighter", "Wavelength shortens as source approaches", "Wavelength lengthens as source moves away", "Light changes color due to temperature"], c: 2, k: "Astrophysics", e: "When a light source moves away, wavelengths stretch (shift toward red), indicating recession." },
            { t: "What is the difference between aerobic and anaerobic respiration?", o: ["Aerobic doesn't need oxygen", "Anaerobic requires oxygen", "Aerobic requires oxygen and produces more ATP; anaerobic doesn't require oxygen", "They produce the same ATP"], c: 2, k: "Cellular Respiration", e: "Aerobic: uses O2, produces ~36 ATP. Anaerobic: no O2, produces ~2 ATP (plus ethanol or lactate)." },
            { t: "What is Hooke's Law?", o: ["F = ma", "F = kx (force proportional to extension)", "E = ½kx²", "PV = nRT"], c: 1, k: "Elasticity", e: "Hooke's Law: F = kx, where F is force, k is spring constant, and x is extension/compression." },
            { t: "What is an action potential?", o: ["Resting state of a neuron", "A rapid change in membrane potential that travels along nerve fibers", "Chemical signal between cells", "Muscle contraction signal"], c: 1, k: "Neurophysiology", e: "An action potential is a rapid depolarization and repolarization wave along a neuron's axon." },
            { t: "What is the significance of the Bohr model?", o: ["Proved atoms are indivisible", "Introduced quantized electron energy levels around the nucleus", "Showed electrons are waves", "Disproved atomic theory"], c: 1, k: "Atomic Models", e: "Bohr's model introduced discrete energy levels for electrons, explaining atomic emission spectra." },
            { t: "What is the buffering capacity of blood?", o: ["Blood can absorb acids without pH change", "Blood maintains pH ~7.35-7.45 using bicarbonate buffer system", "Blood has no buffering", "Blood pH is always exactly 7"], c: 1, k: "Acid-Base Biology", e: "Blood uses the bicarbonate buffer system (H2CO3/HCO3-) to maintain pH between 7.35-7.45." },
            { t: "What is the photoelectric threshold frequency?", o: ["Maximum frequency of light", "Minimum frequency needed to eject electrons from a metal", "Frequency at which light splits", "Average frequency of visible light"], c: 1, k: "Quantum Physics", e: "Below the threshold frequency, no electrons are emitted regardless of light intensity." },
            { t: "What is gene expression?", o: ["DNA replication", "The process by which information from a gene is used to synthesize a functional gene product", "Mutation accumulation", "Chromosome separation"], c: 1, k: "Genetics", e: "Gene expression involves transcription (DNA→mRNA) and translation (mRNA→protein)." },
            { t: "What is the work-energy theorem?", o: ["Work equals force", "Net work done on an object equals its change in kinetic energy", "Energy is always conserved", "Work is independent of displacement"], c: 1, k: "Mechanics", e: "W_net = ΔKE: the net work done on an object changes its kinetic energy by the same amount." },
            { t: "What is genetic drift?", o: ["Directed evolution", "Random changes in allele frequency in small populations", "Natural selection", "Artificial selection"], c: 1, k: "Evolution", e: "Genetic drift is random fluctuation of allele frequencies, most impactful in small populations." },
            { t: "What is the ideal gas law?", o: ["PV = nRT", "PV = constant", "V/T = constant", "P/T = constant"], c: 0, k: "Thermodynamics", e: "PV = nRT combines Boyle's, Charles's, and Avogadro's laws. R = 8.314 J/(mol·K)." },
            { t: "What is the role of ATP synthase?", o: ["Breaks down glucose", "Uses proton gradient to synthesize ATP from ADP + Pi", "Transports oxygen", "Replicates DNA"], c: 1, k: "Bioenergetics", e: "ATP synthase is a molecular turbine that uses the proton motive force to phosphorylate ADP → ATP." },
            { t: "What is the Stefan-Boltzmann Law?", o: ["E ∝ T⁴ for black body radiation", "E = mc²", "F = ma", "PV = nRT"], c: 0, k: "Thermal Radiation", e: "Total energy radiated per unit area by a black body is proportional to T⁴: P = σAT⁴." },
            { t: "What is CRISPR-Cas9?", o: ["A type of microscope", "A gene editing tool that can precisely modify DNA sequences", "A protein synthesis method", "A type of RNA"], c: 1, k: "Genetic Engineering", e: "CRISPR-Cas9 uses guide RNA to target specific DNA sequences for cutting and editing." },
            { t: "What is the de Broglie wavelength?", o: ["Wavelength of visible light", "Wavelength associated with a moving particle: λ = h/p", "Wavelength of X-rays", "Wavelength of sound"], c: 1, k: "Wave-Particle Duality", e: "de Broglie proposed that all matter has wave properties: wavelength λ = h/mv." },
            { t: "What is epigenetics?", o: ["Changes to DNA sequence", "Heritable changes in gene expression without altering the DNA sequence", "Genetic mutations", "DNA repair mechanisms"], c: 1, k: "Molecular Biology", e: "Epigenetics: chemical modifications (methylation, histone changes) that affect gene expression without changing DNA sequence." },
            { t: "What is the photoelectric equation?", o: ["E = hf", "KE_max = hf - φ (work function)", "λ = h/p", "E = mc²"], c: 1, k: "Quantum Mechanics", e: "Einstein's photoelectric equation: maximum kinetic energy of ejected electron = photon energy - work function." },
            { t: "What is the difference between competitive and non-competitive enzyme inhibition?", o: ["Competitive binds to active site; non-competitive binds elsewhere", "Non-competitive binds to active site", "Competitive is irreversible", "They are the same"], c: 0, k: "Enzymology", e: "Competitive inhibitors block the active site; non-competitive bind allosterically, changing enzyme shape." },
            { t: "What is the principle of superposition in quantum mechanics?", o: ["Particles have fixed states", "A quantum system exists in all possible states until measured", "Particles can only be in one state", "States cannot overlap"], c: 1, k: "Quantum Theory", e: "A quantum system exists as a superposition of all possible states until observation collapses it to one." },
            { t: "What is a redox reaction?", o: ["Only oxidation occurs", "Only reduction occurs", "Simultaneous oxidation (electron loss) and reduction (electron gain)", "No electron transfer"], c: 2, k: "Electrochemistry", e: "Redox reactions involve transfer of electrons: one species is oxidized (loses e⁻), another is reduced (gains e⁻)." },
            { t: "What is the role of telomeres?", o: ["Code for proteins", "Protect chromosome ends from degradation during replication", "Initiate cell division", "Produce enzymes"], c: 1, k: "Molecular Genetics", e: "Telomeres are repetitive sequences at chromosome ends that protect against degradation and fusion." },
            { t: "What is the Pauli Exclusion Principle?", o: ["Electrons can share quantum numbers", "No two electrons in an atom can have the same set of four quantum numbers", "Electrons always pair up", "Protons repel electrons"], c: 1, k: "Quantum Chemistry", e: "Pauli's principle: each electron in an atom must have a unique set of quantum numbers (n, l, ml, ms)." },
            { t: "What is the electrochemical series?", o: ["Arrangement of elements by atomic mass", "Ranking of metals by their tendency to lose electrons (reactivity)", "Order of noble gases", "Arrangement by melting point"], c: 1, k: "Electrochemistry", e: "The electrochemical series ranks metals by reduction potential — more reactive metals lose electrons more easily." },
            { t: "What is a black hole?", o: ["A dark region in space", "A region where gravity is so strong that nothing, not even light, can escape", "A collapsed star that emits light", "An empty region of space"], c: 1, k: "Astrophysics", e: "A black hole forms when a massive star collapses; its gravity is so intense that escape velocity exceeds light speed." },
            { t: "What is the Born-Haber cycle?", o: ["A cycle for photosynthesis", "A thermochemical cycle to calculate lattice energy of ionic compounds", "A nuclear decay chain", "An electron transition diagram"], c: 1, k: "Thermochemistry", e: "The Born-Haber cycle applies Hess's Law to determine the lattice energy of ionic crystals from measurable quantities." },
            { t: "What is the significance of the p53 gene?", o: ["Promotes cell growth", "A tumor suppressor gene that regulates cell cycle and apoptosis", "Encodes hemoglobin", "Controls eye color"], c: 1, k: "Cancer Biology", e: "p53 is a tumor suppressor that halts cell division or triggers apoptosis when DNA damage is detected." },
            { t: "What is the Carnot efficiency?", o: ["100% efficiency", "η = 1 - Tc/Th (maximum efficiency of a heat engine)", "η = W/Q", "Always 50%"], c: 1, k: "Thermodynamics", e: "Carnot efficiency η = 1 - Tc/Th represents the theoretical maximum efficiency of any heat engine." },
            { t: "What is a phase diagram?", o: ["Diagram of moon phases", "Graph showing states of matter at different temperatures and pressures", "Electrical circuit diagram", "DNA structure map"], c: 1, k: "Physical Chemistry", e: "Phase diagrams show the conditions (T, P) under which a substance exists as solid, liquid, or gas." },
            { t: "What is apoptosis?", o: ["Uncontrolled cell growth", "Programmed cell death", "Cell division", "Cell differentiation"], c: 1, k: "Cell Biology", e: "Apoptosis is controlled, programmed cell death essential for development and removing damaged cells." },
            { t: "What is the Schrödinger equation?", o: ["F = ma for quantum particles", "A wave equation describing how quantum states evolve over time", "E = mc²", "PV = nRT"], c: 1, k: "Quantum Mechanics", e: "The Schrödinger equation describes the wave function evolution of quantum systems: iħ∂ψ/∂t = Ĥψ." },
            { t: "What is the Henderson-Hasselbalch equation?", o: ["pH = pKa + log([A⁻]/[HA])", "PV = nRT", "E = hf", "F = kq1q2/r²"], c: 0, k: "Buffer Chemistry", e: "Henderson-Hasselbalch: pH = pKa + log([conjugate base]/[weak acid]) — used for buffer calculations." },
            { t: "What is a restriction enzyme?", o: ["Enzyme that builds DNA", "Enzyme that cuts DNA at specific recognition sequences", "Enzyme for protein synthesis", "Enzyme that copies RNA"], c: 1, k: "Molecular Biology", e: "Restriction enzymes (endonucleases) cut DNA at specific palindromic sequences — key tools in genetic engineering." },
            { t: "What is the Rydberg formula?", o: ["Calculates gravitational force", "Predicts wavelengths of spectral lines of hydrogen", "Determines molecular mass", "Calculates reaction rates"], c: 1, k: "Atomic Spectroscopy", e: "1/λ = R(1/n₁² - 1/n₂²) predicts the wavelengths of hydrogen emission lines." },
            { t: "What is the difference between DNA replication and transcription?", o: ["They are the same", "Replication copies entire DNA; transcription copies a gene to mRNA", "Transcription copies entire DNA", "Replication produces RNA"], c: 1, k: "Molecular Biology", e: "Replication: entire DNA is copied (DNA→DNA). Transcription: specific gene is copied to mRNA (DNA→RNA)." },
            { t: "What is the Compton effect?", o: ["Light absorption by metals", "Increase in wavelength of X-rays scattered by electrons", "Light diffraction", "Photoelectric emission"], c: 1, k: "Quantum Physics", e: "Compton scattering: X-ray photons lose energy to electrons, resulting in increased wavelength." },
            { t: "What is the Michaelis-Menten equation?", o: ["V = Vmax[S]/(Km + [S])", "F = ma", "PV = nRT", "E = hf"], c: 0, k: "Enzyme Kinetics", e: "Michaelis-Menten: relates reaction rate to substrate concentration, defining Km (substrate affinity) and Vmax." },
            { t: "What is nuclear fission?", o: ["Combining light nuclei", "Splitting a heavy nucleus into lighter nuclei, releasing energy", "Electron capture", "Radioactive decay"], c: 1, k: "Nuclear Physics", e: "Fission splits heavy atoms (like U-235) into smaller fragments, releasing enormous energy." },
            { t: "What is PCR (Polymerase Chain Reaction)?", o: ["A method to sequence proteins", "A technique to amplify specific DNA sequences exponentially", "A type of gene therapy", "A method to measure pH"], c: 1, k: "Biotechnology", e: "PCR uses repeated cycles of denaturation, annealing, and extension to exponentially amplify DNA." },
            { t: "What is the mass-energy equivalence?", o: ["E = mc²", "F = ma", "PV = nRT", "V = IR"], c: 0, k: "Special Relativity", e: "Einstein's E = mc² shows mass and energy are interchangeable; a small mass converts to enormous energy." },
            { t: "What is gel electrophoresis?", o: ["A method to grow crystals", "Separating DNA/protein fragments by size using electric field through a gel", "Mixing chemicals", "Measuring temperature"], c: 1, k: "Molecular Biology", e: "Gel electrophoresis separates molecules by size — smaller fragments move faster through the gel matrix." },
            { t: "What is the Chandrasekhar limit?", o: ["Maximum planet size", "Maximum mass (~1.4 solar masses) of a white dwarf star before collapse", "Minimum star temperature", "Speed of light"], c: 1, k: "Stellar Physics", e: "The Chandrasekhar limit (~1.4 M☉) is the maximum mass of a stable white dwarf." },
            { t: "What is Western blotting?", o: ["DNA detection technique", "A technique to detect specific proteins using antibodies", "RNA sequencing method", "Cell counting method"], c: 1, k: "Proteomics", e: "Western blot separates proteins by gel electrophoresis, then uses antibodies to detect specific proteins." },
            { t: "What is Lenz's Law?", o: ["Current creates magnetic field", "Induced current opposes the change in magnetic flux that caused it", "Like charges repel", "Voltage = Current × Resistance"], c: 1, k: "Electromagnetism", e: "Lenz's Law: the direction of induced current opposes the change in magnetic flux producing it." },
            { t: "What is the difference between SN1 and SN2 reactions?", o: ["SN1 is bimolecular", "SN2 is unimolecular", "SN1 goes through carbocation intermediate; SN2 is one-step with inversion", "They are identical"], c: 2, k: "Organic Chemistry", e: "SN1: two-step via carbocation (unimolecular). SN2: one-step concerted mechanism (bimolecular) with Walden inversion." },
            { t: "What is the Hubble constant?", o: ["Speed of light", "Rate of expansion of the universe (velocity per unit distance)", "Gravitational constant", "Planck's constant"], c: 1, k: "Cosmology", e: "Hubble's constant H₀ relates galaxy recession velocity to distance: v = H₀d, measuring universe expansion rate." },
            { t: "What is CRISPR used for in medicine?", o: ["Imaging organs", "Precisely editing genes to potentially cure genetic diseases", "Measuring blood pressure", "Detecting X-rays"], c: 1, k: "Gene Therapy", e: "CRISPR enables precise gene editing to correct mutations causing diseases like sickle cell anemia." },
        ],
        4: [
            { t: "What is quantum entanglement?", o: ["Two particles in the same location", "Correlated quantum states where measuring one instantly determines the other regardless of distance", "Particles with the same mass", "Classical momentum transfer"], c: 1, k: "Quantum Information", e: "Entangled particles share quantum states — measuring one collapses the other's state instantaneously." },
            { t: "Explain the concept of wave-particle duality.", o: ["Waves and particles are unrelated", "Matter and light exhibit both wave-like and particle-like properties", "Only light has wave properties", "Only electrons have particle properties"], c: 1, k: "Quantum Mechanics", e: "de Broglie showed all matter has wave properties; the double-slit experiment demonstrates both behaviors." },
            { t: "What is the Standard Model of particle physics?", o: ["A model of the solar system", "The theoretical framework classifying all known fundamental particles and forces", "A model of atomic orbitals", "A model of chemical reactions"], c: 1, k: "Particle Physics", e: "The Standard Model describes 17 fundamental particles (quarks, leptons, bosons) and 3 of 4 fundamental forces." },
            { t: "What is the significance of Hubble's Law?", o: ["Stars are static", "Galaxies are moving toward us", "The velocity of a galaxy is proportional to its distance — the universe is expanding", "The universe is contracting"], c: 2, k: "Cosmology", e: "Hubble's Law (v = H₀d) shows that distant galaxies recede faster, proving universe expansion." },
            { t: "What is a Bose-Einstein condensate?", o: ["A type of crystal", "A state of matter formed at temperatures near absolute zero where atoms merge into a single quantum entity", "A chemical solution", "A type of plasma"], c: 1, k: "Quantum States of Matter", e: "At near-absolute zero, atoms occupy the same quantum state, behaving as a single 'super-atom.'" },
            { t: "What is the cosmological redshift?", o: ["Light bending around stars", "Stretching of light wavelength due to the expansion of space itself", "Change in color due to temperature", "Doppler effect only"], c: 1, k: "General Relativity", e: "Cosmological redshift occurs as space itself expands, stretching photon wavelengths during transit." },
            { t: "What is the principle behind a tokamak?", o: ["Nuclear fission reactor", "Uses magnetic confinement to contain plasma for nuclear fusion", "Chemical energy converter", "Solar panel technology"], c: 1, k: "Fusion Physics", e: "Tokamaks use powerful magnetic fields to confine hot plasma (~150M°C) for sustained nuclear fusion reactions." },
            { t: "What is the holographic principle?", o: ["3D images from lasers", "All information in a volume of space can be encoded on its boundary surface", "A projection technique", "A type of telescope"], c: 1, k: "Theoretical Physics", e: "The holographic principle suggests a 3D volume can be fully described by information on its 2D boundary." },
            { t: "What is dark energy?", o: ["Energy from black holes", "A mysterious force causing the accelerating expansion of the universe", "Energy in dark matter", "Nuclear energy"], c: 1, k: "Cosmology", e: "Dark energy comprises ~68% of the universe and drives its accelerating expansion — its nature is unknown." },
            { t: "What is the Higgs mechanism?", o: ["A type of chemical reaction", "The process by which particles acquire mass through interaction with the Higgs field", "A nuclear decay process", "Electromagnetic shielding"], c: 1, k: "Particle Physics", e: "The Higgs field permeates space; particles interact with it to acquire mass — confirmed by Higgs boson discovery at CERN." },
            { t: "What are gravitational waves?", o: ["Ocean waves caused by gravity", "Ripples in spacetime caused by accelerating massive objects", "Sound waves in space", "Light waves from stars"], c: 1, k: "General Relativity", e: "Gravitational waves are spacetime distortions propagating at light speed — first detected by LIGO in 2015." },
            { t: "What is the Dirac equation?", o: ["A gas law equation", "A relativistic wave equation for spin-½ particles predicting antimatter", "E = mc²", "F = ma"], c: 1, k: "Relativistic Quantum Mechanics", e: "Dirac's equation unified quantum mechanics with special relativity and predicted the existence of antimatter." },
            { t: "What is quantum tunneling?", o: ["Digging through quantum materials", "A particle passing through a potential barrier it classically couldn't overcome", "Electron orbiting the nucleus", "Photon absorption"], c: 1, k: "Quantum Mechanics", e: "Quantum tunneling allows particles to traverse energy barriers due to their wave-like probability distributions." },
            { t: "What is the cosmic microwave background (CMB)?", o: ["Microwave radiation from satellites", "Remnant radiation from the Big Bang filling the universe at ~2.7K", "Radio signals from galaxies", "Solar radiation"], c: 1, k: "Cosmology", e: "The CMB is thermal radiation from ~380,000 years after the Big Bang — evidence for the hot Big Bang model." },
            { t: "What is the Casimir effect?", o: ["Gravitational lensing", "An attractive force between two uncharged parallel plates due to quantum vacuum fluctuations", "Magnetic repulsion", "Static electricity"], c: 1, k: "Quantum Field Theory", e: "The Casimir effect: virtual particle fluctuations in vacuum create a measurable force between close plates." },
            { t: "What is supersymmetry (SUSY)?", o: ["A theory that every fermion has a bosonic partner and vice versa", "Symmetry in chemistry", "Mirror image molecules", "Equal forces in mechanics"], c: 0, k: "Beyond Standard Model", e: "SUSY proposes that each Standard Model particle has a 'superpartner' — not yet experimentally confirmed." },
            { t: "What is a quasar?", o: ["A type of star", "An extremely luminous active galactic nucleus powered by a supermassive black hole", "A planet", "A nebula"], c: 1, k: "Astrophysics", e: "Quasars are the most energetic objects in the universe, powered by matter falling into supermassive black holes." },
            { t: "What is the anthropic principle?", o: ["Humans created the universe", "The universe's fundamental constants appear fine-tuned for the existence of conscious observers", "Evolution of intelligence", "AI consciousness"], c: 1, k: "Philosophy of Physics", e: "The anthropic principle observes that physical constants seem precisely tuned to permit complex life." },
            { t: "What is quantum decoherence?", o: ["Quantum coherence increasing", "The process by which quantum superposition is lost through interaction with the environment", "Atoms losing energy", "Light scattering"], c: 1, k: "Quantum Information", e: "Decoherence explains why quantum effects aren't observed at macroscopic scales — environment interactions collapse superpositions." },
            { t: "What is the many-worlds interpretation?", o: ["Multiple planets in the universe", "Every quantum measurement causes the universe to branch into all possible outcomes", "Different dimensions in string theory", "Parallel evolution"], c: 1, k: "Quantum Interpretations", e: "Everett's interpretation: all possible outcomes of quantum measurements are realized in separate branching universes." },
            { t: "What is Hawking radiation?", o: ["Radiation from the Sun", "Theoretical radiation emitted by black holes due to quantum effects near the event horizon", "X-ray radiation", "Cosmic rays"], c: 1, k: "Black Hole Physics", e: "Virtual particle pairs near the event horizon can cause a black hole to slowly lose mass and eventually evaporate." },
            { t: "What is the Pauli exclusion principle's role in white dwarf stability?", o: ["Gravity supports the star", "Electron degeneracy pressure from Pauli exclusion resists gravitational collapse", "Nuclear fusion", "Radiation pressure"], c: 1, k: "Stellar Physics", e: "In white dwarfs, electron degeneracy pressure (from Pauli exclusion) balances gravity, preventing further collapse." },
            { t: "What is the Chandrasekhar limit's significance for stellar evolution?", o: ["Maximum star temperature", "White dwarfs above ~1.4 M☉ collapse into neutron stars or black holes", "Minimum star mass for fusion", "Maximum planet size"], c: 1, k: "Stellar Evolution", e: "Above the Chandrasekhar limit, electron degeneracy can't support the star, leading to type Ia supernova or neutron star formation." },
            { t: "What is the AdS/CFT correspondence?", o: ["A chemistry formula", "A duality between gravity in anti-de Sitter space and conformal field theory on its boundary", "An astronomical coordinate system", "A biological classification"], c: 1, k: "Theoretical Physics", e: "Maldacena's conjecture: quantum gravity in AdS space is equivalent to a CFT on the boundary — a key string theory insight." },
            { t: "What is topological quantum computing?", o: ["Computing with shapes", "Using topological properties of quasiparticles (anyons) for error-resistant quantum computation", "Regular computing on quantum hardware", "Geometric calculation"], c: 1, k: "Quantum Computing", e: "Topological qubits use anyons whose braiding encodes information — inherently resistant to local noise errors." },
            { t: "What is neutrino oscillation?", o: ["Neutrinos vibrating", "Neutrinos changing between electron, muon, and tau flavors as they travel", "Neutrinos decaying", "Neutrinos absorbing energy"], c: 1, k: "Particle Physics", e: "Neutrino oscillation: neutrinos change flavor during propagation, proving they have mass — a Beyond Standard Model phenomenon." },
            { t: "What is the information paradox?", o: ["Forgetting information", "The apparent conflict between quantum mechanics (information conservation) and black hole evaporation", "Data loss in computers", "Memory formation in brains"], c: 1, k: "Black Hole Physics", e: "If black holes evaporate via Hawking radiation, what happens to the information that fell in? This violates unitarity in quantum mechanics." },
            { t: "What is spontaneous symmetry breaking?", o: ["Physical laws changing", "A system's ground state having less symmetry than the underlying laws governing it", "Breaking crystals", "Asymmetric chemical reactions"], c: 1, k: "Quantum Field Theory", e: "The Higgs mechanism is an example: the vacuum state breaks electroweak symmetry, giving particles mass." },
            { t: "What is the Lamb shift?", o: ["A geological fault", "A small energy difference between hydrogen energy levels due to quantum vacuum fluctuations", "A type of redshift", "A chemical shift"], c: 1, k: "Quantum Electrodynamics", e: "The Lamb shift (2S½ vs 2P½ in hydrogen) is caused by vacuum fluctuations — key evidence for QED." },
            { t: "What is quantum chromodynamics (QCD)?", o: ["Study of color in optics", "The theory of the strong interaction between quarks and gluons, based on color charge", "Chemistry of pigments", "Electromagnetic theory"], c: 1, k: "Fundamental Forces", e: "QCD describes how quarks interact via gluons carrying 'color charge' — explains confinement and asymptotic freedom." },
        ]
    },
    Mathematics: {
        1: [
            { t: "What is 15% of 200?", o: ["20", "25", "30", "35"], c: 2, k: "Percentages", e: "15% of 200 = 0.15 × 200 = 30." },
            { t: "What is the area of a rectangle with length 8 and width 5?", o: ["13", "26", "40", "80"], c: 2, k: "Area of Rectangles", e: "Area = length × width = 8 × 5 = 40 square units." },
            { t: "What is the value of 2³?", o: ["6", "8", "9", "16"], c: 1, k: "Exponents", e: "2³ = 2 × 2 × 2 = 8." },
            { t: "What is the sum of angles in a triangle?", o: ["90°", "180°", "270°", "360°"], c: 1, k: "Triangle Properties", e: "The interior angles of any triangle always sum to 180°." },
            { t: "What is the square root of 144?", o: ["10", "11", "12", "14"], c: 2, k: "Square Roots", e: "√144 = 12 because 12 × 12 = 144." },
            { t: "If x + 7 = 15, what is x?", o: ["6", "7", "8", "22"], c: 2, k: "Basic Algebra", e: "x = 15 - 7 = 8." },
            { t: "What is the perimeter of a square with side length 9?", o: ["18", "27", "36", "81"], c: 2, k: "Perimeter", e: "Perimeter of a square = 4 × side = 4 × 9 = 36." },
            { t: "What is 3/4 as a decimal?", o: ["0.25", "0.5", "0.75", "0.34"], c: 2, k: "Fractions to Decimals", e: "3 ÷ 4 = 0.75." },
            { t: "What is the mean of 4, 8, 12, 16, 20?", o: ["10", "12", "14", "16"], c: 1, k: "Mean (Average)", e: "Mean = (4+8+12+16+20)/5 = 60/5 = 12." },
            { t: "What is the value of π (pi) to two decimal places?", o: ["3.12", "3.14", "3.16", "3.18"], c: 1, k: "Constants", e: "π ≈ 3.14159... ≈ 3.14 to two decimal places." },
            { t: "How many sides does a hexagon have?", o: ["5", "6", "7", "8"], c: 1, k: "Polygon Names", e: "A hexagon has 6 sides (hex = 6)." },
            { t: "What is the next prime number after 7?", o: ["8", "9", "10", "11"], c: 3, k: "Prime Numbers", e: "After 7, the next prime is 11 (8, 9, 10 are all composite)." },
            { t: "What is 25% of 80?", o: ["15", "20", "25", "40"], c: 1, k: "Percentages", e: "25% of 80 = 0.25 × 80 = 20." },
            { t: "What is the area of a triangle with base 10 and height 6?", o: ["16", "30", "60", "36"], c: 1, k: "Area of Triangles", e: "Area = ½ × base × height = ½ × 10 × 6 = 30." },
            { t: "What is the LCM of 4 and 6?", o: ["2", "6", "12", "24"], c: 2, k: "LCM", e: "LCM(4,6) = 12 (smallest number divisible by both 4 and 6)." },
            { t: "What is the GCD (HCF) of 12 and 18?", o: ["2", "3", "6", "9"], c: 2, k: "GCD/HCF", e: "Factors of 12: {1,2,3,4,6,12}. Factors of 18: {1,2,3,6,9,18}. GCD = 6." },
            { t: "What is 5! (5 factorial)?", o: ["20", "25", "60", "120"], c: 3, k: "Factorials", e: "5! = 5 × 4 × 3 × 2 × 1 = 120." },
            { t: "If a triangle has sides 3, 4, 5, is it a right triangle?", o: ["Yes", "No", "Need more info", "Only if angle is given"], c: 0, k: "Pythagorean Theorem", e: "3² + 4² = 9 + 16 = 25 = 5². Yes, it satisfies the Pythagorean theorem." },
            { t: "What is the slope of a horizontal line?", o: ["1", "0", "Undefined", "-1"], c: 1, k: "Linear Equations", e: "A horizontal line has zero slope (no vertical change)." },
            { t: "What is the value of |-7|?", o: ["-7", "0", "7", "49"], c: 2, k: "Absolute Value", e: "The absolute value of -7 is 7 (distance from zero)." },
            { t: "What type of angle is 90°?", o: ["Acute", "Right", "Obtuse", "Straight"], c: 1, k: "Angle Types", e: "A 90° angle is called a right angle." },
            { t: "What is 2/5 + 1/5?", o: ["3/10", "3/5", "1/2", "2/3"], c: 1, k: "Fraction Addition", e: "Same denominator: 2/5 + 1/5 = 3/5." },
            { t: "How many vertices does a cube have?", o: ["4", "6", "8", "12"], c: 2, k: "3D Shapes", e: "A cube has 8 vertices (corners)." },
            { t: "What is the circumference formula for a circle?", o: ["C = πr", "C = 2πr", "C = πr²", "C = 2πr²"], c: 1, k: "Circle Properties", e: "Circumference = 2πr or πd (where d is diameter)." },
            { t: "What is 0.6 as a fraction?", o: ["6/100", "3/5", "2/3", "1/6"], c: 1, k: "Decimals to Fractions", e: "0.6 = 6/10 = 3/5 (simplified)." },
            { t: "What is the volume of a cube with side 3?", o: ["9", "18", "27", "81"], c: 2, k: "Volume", e: "Volume of cube = side³ = 3³ = 27 cubic units." },
            { t: "What is the median of: 3, 7, 9, 1, 5?", o: ["3", "5", "7", "9"], c: 1, k: "Median", e: "Sorted: 1, 3, 5, 7, 9. The middle value is 5." },
            { t: "What is 3 × (4 + 2)?", o: ["14", "18", "10", "24"], c: 1, k: "Order of Operations", e: "Parentheses first: 4 + 2 = 6. Then 3 × 6 = 18." },
            { t: "What is the reciprocal of 4?", o: ["4", "-4", "1/4", "0.4"], c: 2, k: "Reciprocals", e: "The reciprocal of 4 is 1/4 (flip the fraction: 4/1 → 1/4)." },
            { t: "If y = 3x + 1 and x = 2, what is y?", o: ["5", "6", "7", "8"], c: 2, k: "Linear Functions", e: "y = 3(2) + 1 = 6 + 1 = 7." },
            { t: "What is the mode of: 2, 3, 3, 5, 7, 3, 8?", o: ["2", "3", "5", "7"], c: 1, k: "Mode", e: "The mode is 3 — it appears most frequently (3 times)." },
            { t: "What is 10² - 6²?", o: ["16", "36", "64", "100"], c: 2, k: "Exponents", e: "10² - 6² = 100 - 36 = 64." },
            { t: "What is a ratio of 15 to 5 in simplest form?", o: ["15:5", "5:1", "3:1", "1:3"], c: 2, k: "Ratios", e: "15:5 = 3:1 (divide both by 5)." },
            { t: "What type of triangle has all sides equal?", o: ["Isosceles", "Scalene", "Equilateral", "Right"], c: 2, k: "Triangle Types", e: "An equilateral triangle has all three sides equal and all angles = 60°." },
            { t: "What is 7 × 8?", o: ["48", "54", "56", "64"], c: 2, k: "Multiplication", e: "7 × 8 = 56." },
            { t: "What is the probability of getting heads on a fair coin flip?", o: ["0.25", "0.5", "0.75", "1.0"], c: 1, k: "Basic Probability", e: "P(heads) = 1/2 = 0.5 for a fair coin." },
            { t: "What is 4² + 3²?", o: ["7", "12", "25", "49"], c: 2, k: "Pythagorean Numbers", e: "4² + 3² = 16 + 9 = 25." },
            { t: "What is the supplement of a 60° angle?", o: ["30°", "60°", "90°", "120°"], c: 3, k: "Supplementary Angles", e: "Supplementary angles add to 180°: 180° - 60° = 120°." },
            { t: "What is the area of a circle with radius 7? (use π ≈ 22/7)", o: ["44", "88", "154", "308"], c: 2, k: "Circle Area", e: "A = πr² = (22/7) × 7² = (22/7) × 49 = 154." },
            { t: "Simplify: 12/18", o: ["3/4", "2/3", "6/9", "4/6"], c: 1, k: "Fraction Simplification", e: "GCD(12,18) = 6. So 12/18 = 2/3." },
            { t: "What is the next number in the sequence: 2, 4, 8, 16, ...?", o: ["20", "24", "28", "32"], c: 3, k: "Geometric Sequences", e: "Each term doubles: 16 × 2 = 32." },
            { t: "What is the complement of a 35° angle?", o: ["55°", "65°", "145°", "325°"], c: 0, k: "Complementary Angles", e: "Complementary angles sum to 90°: 90° - 35° = 55°." },
            { t: "What is -3 × -4?", o: ["-12", "-7", "7", "12"], c: 3, k: "Integer Multiplication", e: "Negative × negative = positive: -3 × -4 = 12." },
            { t: "Express 0.125 as a fraction.", o: ["1/4", "1/5", "1/8", "1/10"], c: 2, k: "Decimal Conversion", e: "0.125 = 125/1000 = 1/8." },
            { t: "What is the surface area of a cube with side 4?", o: ["16", "48", "64", "96"], c: 3, k: "Surface Area", e: "Surface area = 6 × side² = 6 × 16 = 96." },
            { t: "If 2x - 3 = 11, what is x?", o: ["4", "5.5", "7", "14"], c: 2, k: "Solving Equations", e: "2x = 14, so x = 7." },
            { t: "What is the range of: 12, 5, 8, 20, 3?", o: ["8", "12", "15", "17"], c: 3, k: "Range", e: "Range = max - min = 20 - 3 = 17." },
            { t: "What shape has exactly one pair of parallel sides?", o: ["Rectangle", "Rhombus", "Trapezoid", "Parallelogram"], c: 2, k: "Quadrilaterals", e: "A trapezoid (trapezium) has exactly one pair of parallel sides." },
            { t: "What is 1000 in Roman numerals?", o: ["C", "D", "L", "M"], c: 3, k: "Roman Numerals", e: "M = 1000 in Roman numerals." },
            { t: "What is the sum of interior angles of a quadrilateral?", o: ["180°", "270°", "360°", "540°"], c: 2, k: "Polygon Angles", e: "Sum of interior angles = (n-2)×180° = (4-2)×180° = 360°." },
            { t: "What is 2/3 of 90?", o: ["30", "45", "60", "75"], c: 2, k: "Fraction of a Number", e: "2/3 × 90 = 180/3 = 60." },
            { t: "What is 10⁰?", o: ["0", "1", "10", "100"], c: 1, k: "Zero Exponent", e: "Any non-zero number raised to power 0 equals 1." },
            { t: "What is the formula for the area of a parallelogram?", o: ["A = l × w", "A = base × height", "A = ½ × b × h", "A = πr²"], c: 1, k: "Parallelogram Area", e: "Area = base × height (perpendicular height, not slant side)." },
            { t: "Convert 3/8 to a percentage.", o: ["33.3%", "37.5%", "38%", "40%"], c: 1, k: "Fraction to Percent", e: "3/8 = 0.375 = 37.5%." },
            { t: "What is the greatest common factor of 24 and 36?", o: ["4", "6", "8", "12"], c: 3, k: "GCF", e: "Factors of 24: {1,2,3,4,6,8,12,24}. Factors of 36: {1,2,3,4,6,9,12,18,36}. GCF = 12." },
            { t: "How many degrees in a straight angle?", o: ["90°", "180°", "270°", "360°"], c: 1, k: "Angle Measurement", e: "A straight angle measures exactly 180°." },
            { t: "What is (-2)³?", o: ["-6", "-8", "6", "8"], c: 1, k: "Negative Exponents", e: "(-2)³ = (-2)×(-2)×(-2) = -8." },
            { t: "What is the Pythagorean theorem?", o: ["a + b = c", "a² + b² = c²", "2a + 2b = c", "a × b = c²"], c: 1, k: "Right Triangles", e: "In a right triangle: a² + b² = c², where c is the hypotenuse." },
            { t: "What is the perimeter of a rectangle with length 12 and width 5?", o: ["17", "34", "60", "120"], c: 1, k: "Perimeter", e: "Perimeter = 2(length + width) = 2(12 + 5) = 34." },
            { t: "What is 8 ÷ 0?", o: ["0", "8", "1", "Undefined"], c: 3, k: "Division by Zero", e: "Division by zero is undefined — you cannot divide any number by zero." },
        ],
        2: [
            { t: "What is the derivative of f(x) = x³?", o: ["x²", "3x²", "3x", "x³"], c: 1, k: "Basic Derivatives", e: "Using the power rule: d/dx[xⁿ] = nxⁿ⁻¹, so d/dx[x³] = 3x²." },
            { t: "What is the slope-intercept form of a linear equation?", o: ["y = mx + b", "ax + by = c", "y - y1 = m(x - x1)", "x/a + y/b = 1"], c: 0, k: "Linear Equations", e: "y = mx + b, where m is the slope and b is the y-intercept." },
            { t: "What is the quadratic formula?", o: ["x = -b/2a", "x = (-b ± √(b²-4ac))/2a", "x = b² - 4ac", "x = -b ± √(b²-ac)"], c: 1, k: "Quadratic Equations", e: "x = (-b ± √(b²-4ac))/2a solves ax² + bx + c = 0." },
            { t: "What is the integral of 2x dx?", o: ["x²", "x² + C", "2x²", "2x² + C"], c: 1, k: "Basic Integration", e: "∫2x dx = 2·(x²/2) + C = x² + C." },
            { t: "What is sin(30°)?", o: ["0", "1/2", "√2/2", "√3/2"], c: 1, k: "Trigonometry", e: "sin(30°) = 1/2 — one of the standard angle values." },
            { t: "What is the determinant of matrix [[2,3],[1,4]]?", o: ["5", "8", "11", "-1"], c: 0, k: "Linear Algebra", e: "det = ad - bc = (2)(4) - (3)(1) = 8 - 3 = 5." },
            { t: "What does the discriminant (b²-4ac) tell us about quadratic roots?", o: ["Always positive", "If positive: 2 real roots; zero: 1 root; negative: no real roots", "The sum of roots", "The product of roots"], c: 1, k: "Discriminant Analysis", e: "Δ > 0: two distinct real roots. Δ = 0: one repeated root. Δ < 0: two complex conjugate roots." },
            { t: "What is the sum of the first n natural numbers?", o: ["n(n-1)/2", "n(n+1)/2", "n²", "n(n+1)"], c: 1, k: "Arithmetic Series", e: "Gauss's formula: 1 + 2 + ... + n = n(n+1)/2." },
            { t: "What is log₁₀(1000)?", o: ["2", "3", "4", "10"], c: 1, k: "Logarithms", e: "log₁₀(1000) = 3 because 10³ = 1000." },
            { t: "What is the Pythagorean identity in trigonometry?", o: ["sin²θ + cos²θ = 1", "sin θ + cos θ = 1", "tan²θ + 1 = sec²θ", "sin θ = cos(90° - θ)"], c: 0, k: "Trigonometric Identities", e: "sin²θ + cos²θ = 1 is the fundamental Pythagorean identity." },
            { t: "What is a function that has an inverse?", o: ["Any function", "A one-to-one (injective) function", "A constant function", "A quadratic function"], c: 1, k: "Inverse Functions", e: "Only one-to-one (bijective) functions have inverses — each output maps to exactly one input." },
            { t: "What is the distance formula between two points?", o: ["d = |x2-x1|", "d = √((x2-x1)² + (y2-y1)²)", "d = (x2-x1) + (y2-y1)", "d = √(x² + y²)"], c: 1, k: "Coordinate Geometry", e: "Distance = √((x₂-x₁)² + (y₂-y₁)²) — derived from the Pythagorean theorem." },
            { t: "What is the derivative of sin(x)?", o: ["-cos(x)", "cos(x)", "sin(x)", "tan(x)"], c: 1, k: "Trigonometric Derivatives", e: "d/dx[sin(x)] = cos(x)." },
            { t: "What does a negative exponent mean?", o: ["Multiply by negative", "Take the reciprocal", "Subtract from base", "Not defined"], c: 1, k: "Exponent Rules", e: "a⁻ⁿ = 1/aⁿ — a negative exponent means the reciprocal." },
            { t: "What is the formula for combinations?", o: ["nPr = n!/(n-r)!", "nCr = n!/(r!(n-r)!)", "nCr = n!/r!", "nCr = (n-r)!"], c: 1, k: "Combinatorics", e: "nCr = n!/(r!(n-r)!) counts ways to choose r items from n without regard to order." },
            { t: "What is the sum of an infinite geometric series with |r| < 1?", o: ["a/(1+r)", "a/(1-r)", "ar/(1-r)", "a(1-r)"], c: 1, k: "Infinite Series", e: "Sum = a/(1-r) where a is the first term and r is the common ratio." },
            { t: "What is the chain rule in calculus?", o: ["d/dx[f+g] = f'+g'", "d/dx[f·g] = f'g+fg'", "d/dx[f(g(x))] = f'(g(x))·g'(x)", "d/dx[f/g] = (f'g-fg')/g²"], c: 2, k: "Differentiation Rules", e: "Chain rule: the derivative of a composite function f(g(x)) is f'(g(x)) × g'(x)." },
            { t: "What is the equation of a circle with center (h,k) and radius r?", o: ["(x-h)² + (y-k)² = r²", "(x+h)² + (y+k)² = r", "x² + y² = r²", "(x-h) + (y-k) = r"], c: 0, k: "Circle Equations", e: "Standard form: (x-h)² + (y-k)² = r², where (h,k) is the center." },
            { t: "What is the product rule for derivatives?", o: ["(fg)' = f'g'", "(fg)' = f'g + fg'", "(fg)' = f'g - fg'", "(fg)' = f'/g'"], c: 1, k: "Differentiation Rules", e: "Product rule: d/dx[f·g] = f'·g + f·g'." },
            { t: "What is the midpoint formula?", o: ["((x1+x2)/2, (y1+y2)/2)", "((x2-x1)/2, (y2-y1)/2)", "(x1·x2, y1·y2)", "((x1-x2), (y1-y2))"], c: 0, k: "Coordinate Geometry", e: "Midpoint = ((x₁+x₂)/2, (y₁+y₂)/2)." },
            { t: "What is the integral of 1/x dx?", o: ["x", "ln|x| + C", "1/x² + C", "x² + C"], c: 1, k: "Integration", e: "∫(1/x)dx = ln|x| + C." },
            { t: "What is cos(60°)?", o: ["0", "1/2", "√2/2", "√3/2"], c: 1, k: "Trigonometry", e: "cos(60°) = 1/2." },
            { t: "What is the degree of polynomial 4x³ + 2x² - x + 7?", o: ["1", "2", "3", "4"], c: 2, k: "Polynomials", e: "The degree is the highest power of x, which is 3." },
            { t: "What is e (Euler's number) approximately?", o: ["2.718", "3.141", "1.618", "2.236"], c: 0, k: "Mathematical Constants", e: "e ≈ 2.71828... — the base of natural logarithms." },
            { t: "What is the fundamental theorem of calculus?", o: ["Derivatives and integrals are unrelated", "Integration and differentiation are inverse operations", "All functions are integrable", "Limits don't exist"], c: 1, k: "Calculus", e: "The FTC links differentiation and integration: ∫ₐᵇ f'(x)dx = f(b) - f(a)." },
            { t: "What is the dot product of vectors (1,2,3) and (4,5,6)?", o: ["15", "32", "21", "9"], c: 1, k: "Vector Operations", e: "Dot product = 1×4 + 2×5 + 3×6 = 4 + 10 + 18 = 32." },
            { t: "What is the derivative of eˣ?", o: ["xeˣ⁻¹", "eˣ", "1/eˣ", "ln(x)"], c: 1, k: "Exponential Derivatives", e: "d/dx[eˣ] = eˣ — the exponential function is its own derivative." },
            { t: "What is the binomial theorem used for?", o: ["Factoring polynomials", "Expanding expressions of the form (a+b)ⁿ", "Solving linear equations", "Finding roots"], c: 1, k: "Binomial Theorem", e: "The binomial theorem expands (a+b)ⁿ = Σ nCk · aⁿ⁻ᵏ · bᵏ." },
            { t: "What is an asymptote?", o: ["A point on a curve", "A line a curve approaches but never touches", "The maximum of a function", "A tangent line"], c: 1, k: "Function Behavior", e: "An asymptote is a line that a function approaches as x or y tends to infinity." },
            { t: "What is the standard deviation a measure of?", o: ["Central tendency", "Spread/dispersion of data from the mean", "The highest value", "The mode"], c: 1, k: "Statistics", e: "Standard deviation measures how spread out data values are around the mean." },
            { t: "What is i (imaginary unit)?", o: ["√(-2)", "√(-1)", "-1", "1/0"], c: 1, k: "Complex Numbers", e: "i = √(-1), the imaginary unit. i² = -1." },
            { t: "What is the area under a curve from a to b?", o: ["f(b) - f(a)", "∫ₐᵇ f(x)dx", "f'(x)", "lim f(x)"], c: 1, k: "Definite Integrals", e: "The definite integral ∫ₐᵇ f(x)dx gives the signed area under the curve." },
            { t: "What is L'Hôpital's Rule used for?", o: ["Finding derivatives", "Evaluating limits of indeterminate forms (0/0 or ∞/∞)", "Solving equations", "Integration"], c: 1, k: "Limits", e: "L'Hôpital's Rule: if lim f/g gives 0/0 or ∞/∞, then lim f/g = lim f'/g'." },
            { t: "What is the cross product of two vectors used for?", o: ["Finding a scalar", "Finding a vector perpendicular to both input vectors", "Finding the angle", "Finding magnitude only"], c: 1, k: "Vector Algebra", e: "The cross product a × b produces a vector perpendicular to both a and b." },
            { t: "What is the Maclaurin series for eˣ?", o: ["Σ xⁿ/n! from n=0 to ∞", "Σ (-1)ⁿxⁿ/n!", "Σ xⁿ from n=0 to ∞", "Σ nxⁿ"], c: 0, k: "Taylor Series", e: "eˣ = 1 + x + x²/2! + x³/3! + ... = Σ xⁿ/n!." },
            { t: "What is the Fibonacci sequence?", o: ["1, 2, 3, 4, 5...", "Each term is the sum of the two preceding terms: 1, 1, 2, 3, 5, 8...", "Powers of 2: 1, 2, 4, 8...", "Prime numbers"], c: 1, k: "Number Sequences", e: "Fibonacci: F(n) = F(n-1) + F(n-2), starting with F(1)=1, F(2)=1." },
            { t: "What is the derivative of ln(x)?", o: ["1/x", "x", "eˣ", "ln(x)/x"], c: 0, k: "Logarithmic Derivatives", e: "d/dx[ln(x)] = 1/x." },
            { t: "What is a matrix eigenvalue?", o: ["The trace of a matrix", "A scalar λ where Av = λv for some non-zero vector v", "The determinant", "The inverse"], c: 1, k: "Linear Algebra", e: "Eigenvalue λ satisfies Av = λv — the matrix scales eigenvector v by factor λ." },
            { t: "What is integration by parts formula?", o: ["∫uv dx", "∫u dv = uv - ∫v du", "∫u dv = uv + ∫v du", "∫(u+v)dx = ∫u dx + ∫v dx"], c: 1, k: "Integration Techniques", e: "Integration by parts: ∫u dv = uv - ∫v du — derived from the product rule." },
            { t: "What is a limit?", o: ["The maximum value of f(x)", "The value f(x) approaches as x approaches a specific value", "The derivative of f(x)", "The integral of f(x)"], c: 1, k: "Calculus Foundations", e: "A limit describes the value a function approaches as the input approaches a particular point." },
            { t: "What is Cramer's Rule?", o: ["A factoring method", "A method to solve systems of linear equations using determinants", "A derivative rule", "An integration technique"], c: 1, k: "Linear Algebra", e: "Cramer's Rule solves a system of linear equations by computing ratios of determinants." },
            { t: "What is the formula for permutations?", o: ["nPr = n!/(n-r)!", "nPr = n!/r!", "nPr = n!/(r!(n-r)!)", "nPr = (n+r)!"], c: 0, k: "Combinatorics", e: "nPr = n!/(n-r)! counts ordered arrangements of r items from n." },
            { t: "What is a geometric series?", o: ["Each term differs by a constant", "Each term is multiplied by a constant ratio", "Terms are random", "Terms decrease by 1"], c: 1, k: "Series", e: "A geometric series has a constant ratio r between consecutive terms: a, ar, ar², ar³, ..." },
            { t: "What is partial fraction decomposition?", o: ["Breaking a polynomial into factors", "Breaking a rational function into simpler fractions", "Finding partial derivatives", "Incomplete factoring"], c: 1, k: "Integration Techniques", e: "Partial fractions decomposes P(x)/Q(x) into simpler fractions for easier integration." },
            { t: "What is the volume of a sphere?", o: ["4πr²", "4/3 πr³", "2πr³", "πr³"], c: 1, k: "3D Geometry", e: "Volume of a sphere = (4/3)πr³." },
            { t: "What is a Taylor series?", o: ["A series of constants", "A polynomial approximation of a function around a point", "A divergent series", "A series of primes"], c: 1, k: "Analysis", e: "A Taylor series represents a function as an infinite sum of terms computed from derivatives at a single point." },
            { t: "What is the power rule for integration?", o: ["∫xⁿ dx = xⁿ⁺¹ + C", "∫xⁿ dx = xⁿ⁺¹/(n+1) + C (n≠-1)", "∫xⁿ dx = nxⁿ⁻¹ + C", "∫xⁿ dx = xⁿ/n + C"], c: 1, k: "Integration", e: "∫xⁿ dx = xⁿ⁺¹/(n+1) + C for n ≠ -1." },
            { t: "What is Bayes' theorem?", o: ["P(A|B) = P(A)P(B)", "P(A|B) = P(B|A)P(A)/P(B)", "P(A|B) = P(A)+P(B)", "P(A|B) = 1-P(B|A)"], c: 1, k: "Probability", e: "Bayes: P(A|B) = P(B|A)·P(A)/P(B) — updates probability given new evidence." },
            { t: "What is a convergent series?", o: ["A series that goes to infinity", "A series whose partial sums approach a finite limit", "A series with all positive terms", "A constant series"], c: 1, k: "Series Convergence", e: "A convergent series has partial sums that approach a finite value as more terms are added." },
        ],
        3: [
            { t: "What is the Euler-Lagrange equation?", o: ["∂F/∂y - d/dx(∂F/∂y') = 0", "F = ma", "∫F dx = 0", "∂F/∂x = 0"], c: 0, k: "Calculus of Variations", e: "The Euler-Lagrange equation is the fundamental condition for finding extremals of functionals." },
            { t: "What does it mean for a topological space to be compact?", o: ["It's finite", "Every open cover has a finite subcover", "It's bounded", "It has no holes"], c: 1, k: "Topology", e: "Compactness: every open cover of the space has a finite subcover." },
            { t: "What is φ(12) (Euler's totient)?", o: ["4", "6", "8", "11"], c: 0, k: "Number Theory", e: "Numbers coprime to 12 in {1,...,12}: {1,5,7,11} → φ(12) = 4." },
            { t: "What is the Taylor series of eˣ at 0?", o: ["Σ xⁿ/n! (n=0 to ∞)", "Σ (-1)ⁿx²ⁿ/(2n)!", "Σ xⁿ (n=0 to ∞)", "1 + x + x²/2 + x³/3"], c: 0, k: "Taylor/Maclaurin Series", e: "eˣ = Σ(xⁿ/n!) = 1 + x + x²/2! + x³/3! + ..." },
            { t: "What does Cauchy's Residue Theorem compute?", o: ["Derivatives of complex functions", "Contour integrals using residues at singularities", "Real-valued integrals only", "Roots of polynomials"], c: 1, k: "Complex Analysis", e: "∮f(z)dz = 2πi × Σ(residues inside the contour)." },
            { t: "What is a Hilbert space?", o: ["A finite vector space", "A complete inner product space generalizing Euclidean space to infinite dimensions", "A topological group", "A measure space"], c: 1, k: "Functional Analysis", e: "A Hilbert space is a complete inner product space — the setting for quantum mechanics." },
            { t: "What is the Fourier Transform?", o: ["A polynomial expansion", "Decomposes a function into its constituent frequencies", "A matrix operation", "A differential equation"], c: 1, k: "Harmonic Analysis", e: "The Fourier Transform represents a function as a sum of sinusoidal frequency components." },
            { t: "What is a group in abstract algebra?", o: ["A set of numbers", "A set with a binary operation satisfying closure, associativity, identity, and invertibility", "Any collection of objects", "A ring without multiplication"], c: 1, k: "Abstract Algebra", e: "A group (G, ∗) satisfies closure, associativity, has an identity element, and every element has an inverse." },
            { t: "What is the Cauchy-Riemann equations for?", o: ["Solving real equations", "Conditions for a complex function to be differentiable (holomorphic)", "Computing residues", "Finding eigenvalues"], c: 1, k: "Complex Analysis", e: "For f(z) = u + iv: ∂u/∂x = ∂v/∂y and ∂u/∂y = -∂v/∂x are necessary for holomorphicity." },
            { t: "What is the Lebesgue integral?", o: ["Same as Riemann integral", "A more general integral measuring 'how much' rather than 'slicing vertically'", "Only for continuous functions", "A finite sum"], c: 1, k: "Measure Theory", e: "The Lebesgue integral generalizes Riemann by integrating over measure sets — handles more functions." },
            { t: "What is the rank-nullity theorem?", o: ["rank + nullity = number of rows", "rank + nullity = number of columns (dimension of domain)", "rank = nullity", "rank × nullity = det(A)"], c: 1, k: "Linear Algebra", e: "For T: V→W, dim(V) = rank(T) + nullity(T) = dim(Image) + dim(Kernel)." },
            { t: "What is a manifold?", o: ["A flat surface", "A topological space locally resembling Euclidean space", "A type of fractal", "An algebraic variety"], c: 1, k: "Differential Geometry", e: "A manifold is a space where each point has a neighborhood homeomorphic to ℝⁿ." },
            { t: "What is Stokes' theorem?", o: ["∫∫ div F = ∫F·n", "∮F·dr = ∫∫(curl F)·dS", "∫f dx = F(b)-F(a)", "div(curl F) = 0"], c: 1, k: "Vector Calculus", e: "Stokes' theorem: the line integral of F around a boundary equals the surface integral of curl F." },
            { t: "What is the Riemann Hypothesis?", o: ["All primes are odd", "All non-trivial zeros of ζ(s) have real part 1/2", "π is rational", "e is algebraic"], c: 1, k: "Number Theory", e: "The unproven conjecture that all non-trivial zeros of the Riemann zeta function have Re(s) = 1/2." },
            { t: "What is a metric space?", o: ["A space with a distance function satisfying positivity, symmetry, and triangle inequality", "Any set", "A normed space only", "A measure space"], c: 0, k: "Analysis", e: "A metric space (X,d) has a distance function d satisfying: d(x,y)≥0, d(x,y)=d(y,x), d(x,z)≤d(x,y)+d(y,z)." },
            { t: "What is the Jordan Normal Form?", o: ["A diagonal matrix", "A near-diagonal form for matrices with Jordan blocks on the diagonal", "The inverse of a matrix", "A row echelon form"], c: 1, k: "Matrix Theory", e: "Every square matrix over ℂ is similar to a Jordan form with eigenvalue blocks on the diagonal." },
            { t: "What is a field in abstract algebra?", o: ["A commutative ring with unity where every non-zero element has a multiplicative inverse", "Any set with addition", "A vector space", "A group with two operations"], c: 0, k: "Abstract Algebra", e: "A field is a set with +, × satisfying: abelian group under both (excluding 0 for ×), and distributivity." },
            { t: "What is Green's Theorem?", o: ["∫∫ curl F = 0", "∮(P dx + Q dy) = ∫∫(∂Q/∂x - ∂P/∂y)dA", "∫F·dr = 0 for all paths", "div F = 0"], c: 1, k: "Vector Calculus", e: "Green's Theorem relates a line integral around a simple closed curve to a double integral over the region." },
            { t: "What is the Galois group of a polynomial?", o: ["The roots of the polynomial", "The group of automorphisms of its splitting field fixing the base field", "Its coefficients", "Its degree"], c: 1, k: "Galois Theory", e: "The Galois group captures the symmetries of the roots and determines solvability by radicals." },
            { t: "What is a tensor?", o: ["A matrix", "A multilinear map that generalizes scalars, vectors, and matrices", "A vector", "A scalar"], c: 1, k: "Multilinear Algebra", e: "Tensors generalize scalars (rank 0), vectors (rank 1), and matrices (rank 2) to arbitrary rank." },
        ],
        4: [
            { t: "What is the Poincaré Conjecture (now theorem)?", o: ["Every 4-manifold is a sphere", "Every simply connected, closed 3-manifold is homeomorphic to the 3-sphere", "All manifolds are flat", "π₁ always trivial"], c: 1, k: "Topology", e: "Proved by Perelman (2003): a closed, simply connected 3-manifold is homeomorphic to S³." },
            { t: "What is the Langlands Program?", o: ["A computer science framework", "A network of conjectures connecting number theory, algebraic geometry, and representation theory", "A calculus technique", "A statistics method"], c: 1, k: "Modern Mathematics", e: "The Langlands Program proposes deep connections between Galois representations and automorphic forms." },
            { t: "What is a sheaf in algebraic geometry?", o: ["A vector bundle", "A tool assigning algebraic data (like functions) to open sets of a topological space, with gluing conditions", "A type of ring", "A differential form"], c: 1, k: "Algebraic Geometry", e: "Sheaves systematically track local-to-global data on topological spaces via restriction and gluing axioms." },
            { t: "What is the Hodge Conjecture?", o: ["All cohomology classes are algebraic", "Certain cohomology classes on projective algebraic varieties are combinations of algebraic cycle classes", "Every manifold has a Kähler metric", "Homology equals cohomology"], c: 1, k: "Algebraic Geometry", e: "The Hodge Conjecture (unsolved Millennium Prize Problem) concerns which cohomology classes come from algebraic cycles." },
            { t: "What is the Yang-Baxter equation?", o: ["A differential equation", "A consistency equation for scattering matrices in integrable systems and quantum groups", "F = ma in quantum form", "A heat equation"], c: 1, k: "Mathematical Physics", e: "The Yang-Baxter equation R₁₂R₁₃R₂₃ = R₂₃R₁₃R₁₂ ensures consistency in exactly solvable models." },
            { t: "What is the Atiyah-Singer Index Theorem?", o: ["A prime number theorem", "Relates the analytical index of an elliptic operator to topological invariants of the manifold", "A fixed-point theorem", "A factoring algorithm"], c: 1, k: "Differential Geometry", e: "The theorem connects analysis (operator index) to topology (Chern character, Todd class) of the underlying manifold." },
        ]
    },
    Programming: {
        1: [
            { t: "What does HTML stand for?", o: ["Hyper Text Markup Language", "High Tech Modern Language", "Hyper Transfer Method Language", "Home Tool Markup Language"], c: 0, k: "Web Basics", e: "HTML = HyperText Markup Language — the standard language for creating web pages." },
            { t: "What is a variable in programming?", o: ["A fixed value", "A named storage location for data", "A type of function", "A loop structure"], c: 1, k: "Programming Basics", e: "A variable is a named container that stores data which can be changed during program execution." },
            { t: "What does CSS stand for?", o: ["Computer Style Sheets", "Creative Style System", "Cascading Style Sheets", "Coded Style Structure"], c: 2, k: "Web Development", e: "CSS = Cascading Style Sheets — controls the presentation and layout of HTML elements." },
            { t: "What is a loop in programming?", o: ["A single instruction", "A structure that repeats code until a condition is met", "A variable type", "A function call"], c: 1, k: "Control Flow", e: "Loops (for, while, do-while) repeat a block of code while a condition remains true." },
            { t: "What is the output of: console.log(typeof 42)?", o: ["'integer'", "'number'", "'float'", "'string'"], c: 1, k: "JavaScript Types", e: "JavaScript has no integer type — all numbers are 'number' (floating-point)." },
            { t: "What does an if-else statement do?", o: ["Loops code", "Executes different code blocks based on a condition", "Declares variables", "Imports modules"], c: 1, k: "Conditional Logic", e: "if-else executes one block when the condition is true, another when false." },
            { t: "What is a function in programming?", o: ["A variable", "A reusable block of code that performs a specific task", "A data type", "A loop"], c: 1, k: "Functions", e: "Functions encapsulate reusable logic, accept parameters, and can return values." },
            { t: "What is the correct way to declare a variable in JavaScript?", o: ["variable x = 5;", "let x = 5;", "int x = 5;", "dim x = 5;"], c: 1, k: "JavaScript Syntax", e: "JavaScript uses let, const, or var to declare variables. let x = 5; is modern best practice." },
            { t: "What is an array?", o: ["A single value", "An ordered collection of values accessible by index", "A function", "A class"], c: 1, k: "Data Structures", e: "An array stores multiple values in a single variable, accessed by numeric index starting at 0." },
            { t: "What does the === operator do in JavaScript?", o: ["Assignment", "Loose equality", "Strict equality (value and type)", "Greater than"], c: 2, k: "JavaScript Operators", e: "=== checks strict equality — both value AND type must match (e.g., 1 === '1' is false)." },
            { t: "What is a string?", o: ["A number", "A sequence of characters", "A boolean", "An array"], c: 1, k: "Data Types", e: "A string is a sequence of characters enclosed in quotes: 'hello' or \"world\"." },
            { t: "What is the purpose of a return statement?", o: ["Ends the program", "Outputs a value from a function back to the caller", "Declares a variable", "Creates a loop"], c: 1, k: "Functions", e: "return exits a function and optionally sends a value back to where the function was called." },
            { t: "What is a boolean?", o: ["A number type", "A string type", "A data type with only true or false values", "A function type"], c: 2, k: "Data Types", e: "Boolean is a data type with exactly two values: true or false." },
            { t: "What does console.log() do?", o: ["Creates a file", "Prints output to the browser console", "Saves data", "Opens a dialog"], c: 1, k: "Debugging", e: "console.log() outputs messages to the browser's developer console for debugging." },
            { t: "What is an object in JavaScript?", o: ["A number", "A collection of key-value pairs", "A function only", "A loop type"], c: 1, k: "JavaScript Objects", e: "Objects store collections of key-value pairs: { name: 'John', age: 25 }." },
            { t: "What is a comment in code?", o: ["Executable code", "Text ignored by the compiler/interpreter for documentation", "A variable", "A function"], c: 1, k: "Code Documentation", e: "Comments are non-executable notes for developers: // single line or /* multi-line */." },
            { t: "What is a for loop?", o: ["A loop that runs once", "A loop with initialization, condition, and increment for controlled iteration", "A conditional statement", "A function declaration"], c: 1, k: "Loop Structures", e: "for (let i = 0; i < 10; i++) { } — runs code a specific number of times." },
            { t: "What is the DOM?", o: ["A programming language", "Document Object Model — a tree representation of HTML for JavaScript manipulation", "A database", "A server"], c: 1, k: "Web APIs", e: "The DOM represents HTML as a tree of objects that JavaScript can read and modify." },
            { t: "What is the output of 10 % 3 in JavaScript?", o: ["3", "3.33", "1", "0"], c: 2, k: "Modulo Operator", e: "% is the modulo operator: 10 % 3 = 1 (remainder of 10 ÷ 3)." },
            { t: "What is an event listener?", o: ["A variable", "A function that waits for and responds to user interactions", "A loop", "A CSS property"], c: 1, k: "Event Handling", e: "Event listeners detect user actions (click, keypress) and execute callback functions." },
            { t: "What is a class in OOP?", o: ["A CSS selector", "A blueprint for creating objects with shared properties and methods", "A variable type", "A loop"], c: 1, k: "Object-Oriented Programming", e: "A class defines the structure (properties) and behavior (methods) that objects of that type will have." },
            { t: "What is a while loop?", o: ["A loop that never stops", "A loop that repeats while a condition is true", "A function call", "A conditional"], c: 1, k: "Loop Structures", e: "while (condition) { code } — repeats as long as the condition evaluates to true." },
            { t: "What is debugging?", o: ["Adding new features", "The process of finding and fixing errors in code", "Writing documentation", "Deploying software"], c: 1, k: "Software Development", e: "Debugging is identifying, isolating, and fixing bugs (errors) in software." },
            { t: "What is a parameter in a function?", o: ["The return value", "A variable listed in the function definition to receive input", "The function name", "A loop counter"], c: 1, k: "Functions", e: "Parameters are placeholders in a function definition that receive values (arguments) when called." },
            { t: "What is JSON?", o: ["A programming language", "JavaScript Object Notation — a text format for data exchange", "A database system", "A web framework"], c: 1, k: "Data Formats", e: "JSON is a lightweight data format using key-value pairs: {\"name\": \"John\", \"age\": 25}." },
            { t: "What does API stand for?", o: ["Application Programming Interface", "Automated Program Interaction", "Advanced Protocol Integration", "Application Process Integration"], c: 0, k: "Software Architecture", e: "API = Application Programming Interface — a set of rules for software components to communicate." },
            { t: "What is a null value?", o: ["Zero", "An empty string", "The intentional absence of any value", "False"], c: 2, k: "Data Types", e: "null represents the deliberate absence of any object value — different from undefined." },
            { t: "What is the difference between == and === in JavaScript?", o: ["No difference", "== checks type, === checks value", "== coerces types, === checks value AND type", "=== is deprecated"], c: 2, k: "JavaScript Operators", e: "== allows type coercion (1 == '1' is true). === requires same type and value (strict)." },
            { t: "What is version control?", o: ["Counting software versions", "A system for tracking changes to code over time", "A type of database", "A testing tool"], c: 1, k: "Software Development", e: "Version control (like Git) tracks code changes, enables collaboration, and allows reverting to previous states." },
            { t: "What is a callback function?", o: ["A function that calls itself", "A function passed as an argument to another function, to be called later", "A loop function", "A constructor"], c: 1, k: "Asynchronous Programming", e: "Callbacks are functions passed to other functions, executed after an operation completes." },
        ],
        2: [
            { t: "What is the time complexity of binary search?", o: ["O(1)", "O(log n)", "O(n)", "O(n²)"], c: 1, k: "Algorithm Analysis", e: "Binary search halves the search space each step, giving O(log n) time complexity." },
            { t: "What HTTP status code means 'Not Found'?", o: ["200", "400", "404", "500"], c: 2, k: "HTTP Protocol", e: "404 Not Found means the server cannot find the requested resource." },
            { t: "What is Git used for?", o: ["Web hosting", "Distributed version control for tracking code changes", "Database management", "UI design"], c: 1, k: "Version Control", e: "Git is a distributed version control system for tracking changes and collaborating on code." },
            { t: "What is the output of typeof null in JavaScript?", o: ["'null'", "'undefined'", "'object'", "'boolean'"], c: 2, k: "JavaScript Quirks", e: "typeof null returns 'object' — a well-known JavaScript bug from its early implementation." },
            { t: "What is SSH used for?", o: ["File transfer only", "Secure remote shell access over a network", "Web browsing", "Email"], c: 1, k: "Network Security", e: "SSH (Secure Shell) provides encrypted remote terminal access and file transfer." },
            { t: "What is a REST API?", o: ["A sleep timer API", "An architectural style using HTTP methods for stateless client-server communication", "A database query language", "A front-end framework"], c: 1, k: "Web Architecture", e: "REST uses HTTP verbs (GET, POST, PUT, DELETE) for stateless resource operations." },
            { t: "What is a stack data structure?", o: ["FIFO", "LIFO (Last In, First Out)", "Random access", "Sorted order"], c: 1, k: "Data Structures", e: "A stack follows LIFO: the last element pushed is the first popped (like a stack of plates)." },
            { t: "What is SQL used for?", o: ["Styling web pages", "Querying and managing relational databases", "Writing server logic", "Version control"], c: 1, k: "Databases", e: "SQL (Structured Query Language) is used to query, insert, update, and delete data in relational databases." },
            { t: "What is recursion?", o: ["A loop type", "A function calling itself to solve smaller instances of a problem", "An error type", "A data structure"], c: 1, k: "Algorithms", e: "Recursion: a function calls itself with a simpler input until reaching a base case." },
            { t: "What is a hash map?", o: ["A sorted array", "A data structure mapping keys to values using a hash function for O(1) average lookup", "A linked list", "A tree"], c: 1, k: "Data Structures", e: "Hash maps use hash functions to compute indices, enabling constant-time average lookups." },
            { t: "What is the difference between GET and POST?", o: ["They are the same", "GET retrieves data; POST sends data to create/update resources", "POST retrieves data", "GET sends data"], c: 1, k: "HTTP Methods", e: "GET requests data (idempotent, cached). POST submits data (not idempotent, can change state)." },
            { t: "What is a linked list?", o: ["An array with fixed size", "A sequence of nodes where each points to the next", "A type of hash table", "A binary tree"], c: 1, k: "Data Structures", e: "Linked lists store elements in nodes, each containing data and a reference to the next node." },
            { t: "What is async/await in JavaScript?", o: ["A loop construct", "Syntactic sugar for handling Promises in a synchronous-looking way", "A CSS feature", "A database query"], c: 1, k: "Asynchronous JavaScript", e: "async/await makes asynchronous code look synchronous — await pauses until a Promise resolves." },
            { t: "What is the MVC pattern?", o: ["Model-View-Controller — separates data, presentation, and logic", "Main-Visual-Code", "Module-Variable-Class", "Multiple-View-Component"], c: 0, k: "Design Patterns", e: "MVC separates concerns: Model (data), View (UI), Controller (logic between them)." },
            { t: "What is a binary tree?", o: ["A tree with unlimited children", "A tree where each node has at most two children", "A sorted array", "A hash table"], c: 1, k: "Data Structures", e: "A binary tree: each node has at most a left child and a right child." },
            { t: "What is TCP/IP?", o: ["A programming language", "The fundamental communication protocol suite of the internet", "A file format", "A web framework"], c: 1, k: "Networking", e: "TCP/IP (Transmission Control Protocol/Internet Protocol) enables reliable data transmission across networks." },
            { t: "What is the difference between a process and a thread?", o: ["They are the same", "A process is an independent program; threads share memory within a process", "A thread is heavier than a process", "Processes share memory"], c: 1, k: "Operating Systems", e: "Processes have separate memory spaces; threads share the process's memory but run concurrently." },
            { t: "What is a closure in JavaScript?", o: ["A closed function", "A function that retains access to its outer scope's variables even after the outer function returns", "A loop closure", "A class method"], c: 1, k: "JavaScript Advanced", e: "A closure 'closes over' its lexical scope — inner functions remember outer variables." },
            { t: "What is Big O notation?", o: ["A math symbol", "A way to describe algorithm time/space complexity in terms of input size growth", "An error type", "A data format"], c: 1, k: "Algorithm Analysis", e: "Big O describes the upper bound of an algorithm's growth rate as input size increases." },
            { t: "What is Docker?", o: ["A programming language", "A platform for containerizing applications in isolated environments", "A web browser", "A database"], c: 1, k: "DevOps", e: "Docker packages applications into containers — lightweight, portable, and consistent across environments." },
        ],
        3: [
            { t: "What design pattern provides a unified interface to a subsystem?", o: ["Singleton", "Facade", "Observer", "Adapter"], c: 1, k: "Design Patterns", e: "The Facade pattern wraps complex subsystems with a simpler high-level interface." },
            { t: "What does the 'I' in ACID stand for?", o: ["Consistency", "Isolation", "Integrity", "Iteration"], c: 1, k: "Database Transactions", e: "Isolation ensures concurrent transactions don't interfere with each other." },
            { t: "What is a monad in functional programming?", o: ["A recursive function", "A type wrapper allowing chaining of operations with a bind function", "A static class", "An error handler"], c: 1, k: "Functional Programming", e: "Monads encapsulate computations, enabling sequential chaining of operations via bind (>>=)." },
            { t: "What is the Event Loop in Node.js?", o: ["A for loop", "The mechanism handling asynchronous operations by offloading to the kernel", "A CSS animation", "A database query"], c: 0, k: "Node.js Architecture", e: "The Event Loop allows Node.js to perform non-blocking I/O by processing callbacks when tasks complete." },
            { t: "Why are B-Trees used in databases?", o: ["Less memory", "Minimize disk reads with high branching factor matching block sizes", "Faster CPU cache", "No balancing needed"], c: 1, k: "Database Internals", e: "B-Trees minimize disk I/O with large branching factors aligned to disk block sizes." },
            { t: "What is the CAP theorem?", o: ["A programming paradigm", "A distributed system can guarantee at most 2 of: Consistency, Availability, Partition Tolerance", "A sorting algorithm", "A security principle"], c: 1, k: "Distributed Systems", e: "CAP: in a partition, you must choose between consistency and availability." },
            { t: "What is WebSocket?", o: ["A REST API", "A protocol for full-duplex, persistent communication between client and server", "A database connection", "A file format"], c: 1, k: "Web Protocols", e: "WebSocket enables bidirectional, real-time communication over a single TCP connection." },
            { t: "What is a deadlock?", o: ["A slow program", "When two or more processes are waiting for each other's resources, none can proceed", "A memory leak", "A syntax error"], c: 1, k: "Concurrency", e: "Deadlock: circular wait condition where processes hold resources needed by others." },
            { t: "What is the Singleton pattern?", o: ["Multiple instances of a class", "A pattern ensuring a class has only one instance with global access", "A factory method", "An observer pattern"], c: 1, k: "Design Patterns", e: "Singleton restricts instantiation to one object — useful for configuration managers, connection pools." },
            { t: "What is garbage collection?", o: ["Deleting files", "Automatic memory management reclaiming memory occupied by unreachable objects", "Clearing the console", "Removing code comments"], c: 1, k: "Memory Management", e: "GC automatically frees memory by identifying and reclaiming objects no longer referenced." },
            { t: "What is a microservice architecture?", o: ["One large application", "An approach where an app is built as small, independently deployable services", "A monolithic design", "A single database system"], c: 1, k: "Software Architecture", e: "Microservices decompose applications into small, focused services communicating via APIs." },
            { t: "What is the Observer pattern?", o: ["A single object monitors itself", "Objects (observers) subscribe to state changes in a subject and are notified automatically", "A loop pattern", "A factory pattern"], c: 1, k: "Design Patterns", e: "Observer: subjects maintain a list of observers and notify them on state changes (pub/sub model)." },
            { t: "What is sharding in databases?", o: ["Encrypting data", "Horizontally partitioning data across multiple database instances", "Backing up data", "Indexing tables"], c: 1, k: "Database Scaling", e: "Sharding distributes data across multiple servers to handle scale beyond a single machine's capacity." },
            { t: "What is the difference between mutex and semaphore?", o: ["They are the same", "Mutex is binary (one thread); semaphore can allow multiple concurrent accesses", "Mutex allows many threads", "Semaphore is binary only"], c: 1, k: "Concurrency", e: "Mutex: exclusive lock (1 thread). Semaphore: counting lock (N threads). Both prevent race conditions." },
            { t: "What is eventual consistency?", o: ["Immediate consistency", "Given enough time without updates, all replicas will converge to the same value", "No consistency guarantee", "Strong consistency"], c: 1, k: "Distributed Systems", e: "Eventual consistency: replicas may temporarily disagree but will converge when updates propagate." },
            { t: "What is a red-black tree?", o: ["A binary tree with colors", "A self-balancing BST with color properties ensuring O(log n) operations", "A graph coloring algorithm", "A hash table"], c: 1, k: "Advanced Data Structures", e: "Red-black trees maintain balance through node coloring rules, guaranteeing O(log n) for insert/delete/search." },
            { t: "What is the Strategy pattern?", o: ["A planning methodology", "Defines a family of interchangeable algorithms encapsulated in separate classes", "A sorting technique", "A deployment strategy"], c: 1, k: "Design Patterns", e: "Strategy pattern lets you swap algorithms at runtime by encapsulating each in its own class." },
            { t: "What is a message queue?", o: ["An email system", "An asynchronous communication mechanism where messages are stored until processed", "A database table", "A log file"], c: 1, k: "System Design", e: "Message queues (RabbitMQ, Kafka) decouple producers from consumers for async, reliable communication." },
            { t: "What is the time complexity of quicksort on average?", o: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], c: 1, k: "Sorting Algorithms", e: "Quicksort averages O(n log n) through divide-and-conquer partitioning." },
            { t: "What is dependency injection?", o: ["Importing libraries", "A pattern where dependencies are provided to a class rather than created internally", "Installing packages", "A testing technique"], c: 1, k: "Software Design", e: "DI provides objects with their dependencies externally, improving testability and decoupling." },
        ],
        4: [
            { t: "What is the Raft consensus protocol?", o: ["A sorting algorithm", "A distributed consensus algorithm using leader election and log replication", "A web framework", "A database query language"], c: 1, k: "Distributed Consensus", e: "Raft uses leader election, log replication, and safety guarantees for distributed consensus." },
            { t: "What is CRDTs?", o: ["A data format", "Conflict-free Replicated Data Types allowing concurrent updates without coordination", "A cache strategy", "A compression algorithm"], c: 1, k: "Distributed Systems", e: "CRDTs enable concurrent updates across replicas that can always be merged without conflicts." },
            { t: "What is the Lambda architecture?", o: ["A serverless framework", "A data processing architecture combining batch and real-time stream processing", "A type of function", "A cloud service"], c: 1, k: "Data Architecture", e: "Lambda architecture serves queries from both batch (comprehensive) and speed (real-time) layers." },
            { t: "What is the Byzantine Generals Problem?", o: ["A military strategy game", "The challenge of achieving consensus in distributed systems with potentially malicious nodes", "A database deadlock", "A sorting problem"], c: 1, k: "Distributed Systems", e: "Byzantine fault tolerance: reaching agreement even when some nodes may send false or conflicting information." },
            { t: "What is a Bloom filter?", o: ["An image filter", "A probabilistic data structure for testing set membership with possible false positives but no false negatives", "A sorting algorithm", "A compression technique"], c: 1, k: "Probabilistic Data Structures", e: "Bloom filters use hash functions to test membership — 'probably in set' or 'definitely not in set'." },
            { t: "What is the actor model?", o: ["A theater programming paradigm", "A concurrency model where 'actors' are independent units communicating via message passing", "A design pattern for UI", "A database model"], c: 1, k: "Concurrency Models", e: "The actor model: each actor has its own state, communicates only via async messages — no shared memory." },
        ]
    },
    History: {
        1: [
            { t: "In which year did the United States declare independence?", o: ["1775", "1776", "1783", "1789"], c: 1, k: "American Revolution", e: "The Declaration of Independence was adopted on July 4, 1776." },
            { t: "Who was the first Emperor of the Roman Empire?", o: ["Julius Caesar", "Augustus Caesar", "Nero", "Marcus Aurelius"], c: 1, k: "Roman Empire", e: "Augustus (Octavian) became the first Roman Emperor in 27 BC." },
            { t: "What organization was created after WWI to maintain peace?", o: ["United Nations", "League of Nations", "NATO", "EU"], c: 1, k: "Post-WWI Diplomacy", e: "The League of Nations was founded in 1920 following the Treaty of Versailles." },
            { t: "What system characterized medieval European society?", o: ["Imperialism", "Feudalism", "Mercantilism", "Capitalism"], c: 1, k: "Medieval Society", e: "Feudalism structured society around land-holding and military service obligations." },
            { t: "When did the Berlin Wall fall?", o: ["1985", "1989", "1991", "1995"], c: 1, k: "Cold War", e: "The Berlin Wall fell on November 9, 1989, leading to German reunification." },
            { t: "Who discovered America in 1492?", o: ["Vasco da Gama", "Ferdinand Magellan", "Christopher Columbus", "Amerigo Vespucci"], c: 2, k: "Age of Exploration", e: "Christopher Columbus reached the Americas in 1492, though indigenous peoples had been there for millennia." },
            { t: "What was the Renaissance?", o: ["A war", "A rebirth of art, culture, and learning in Europe (14th-17th century)", "A religious movement", "An industrial revolution"], c: 1, k: "Cultural History", e: "The Renaissance was a cultural rebirth originating in Italy, reviving classical Greek and Roman ideals." },
            { t: "Who was the first President of the United States?", o: ["Thomas Jefferson", "John Adams", "George Washington", "Benjamin Franklin"], c: 2, k: "American History", e: "George Washington served as the first U.S. President from 1789 to 1797." },
            { t: "What ancient civilization built the pyramids?", o: ["Romans", "Greeks", "Egyptians", "Persians"], c: 2, k: "Ancient History", e: "The ancient Egyptians built the Great Pyramids of Giza around 2560 BC." },
            { t: "What event started World War I?", o: ["Invasion of Poland", "Assassination of Archduke Franz Ferdinand", "Bombing of Pearl Harbor", "Russian Revolution"], c: 1, k: "World War I", e: "The assassination of Archduke Franz Ferdinand of Austria on June 28, 1914, triggered WWI." },
            { t: "What was the Cold War?", o: ["A war fought in winter", "A geopolitical rivalry between the USA and USSR without direct military conflict", "A trade war", "A civil war"], c: 1, k: "Cold War History", e: "The Cold War (1947-1991) was an ideological, political, and economic rivalry between the US and Soviet Union." },
            { t: "Who was Cleopatra?", o: ["A Greek goddess", "The last active ruler of Ptolemaic Egypt", "A Roman senator", "A Babylonian queen"], c: 1, k: "Ancient Egypt", e: "Cleopatra VII was the last pharaoh of ancient Egypt, known for her alliances with Julius Caesar and Mark Antony." },
            { t: "What was the Silk Road?", o: ["A modern highway", "An ancient network of trade routes connecting East Asia to the Mediterranean", "A type of fabric", "A river in China"], c: 1, k: "Trade History", e: "The Silk Road facilitated trade in goods, ideas, and culture between China and the Roman Empire." },
            { t: "When did World War II end?", o: ["1943", "1944", "1945", "1946"], c: 2, k: "World War II", e: "WWII ended in 1945 with Germany's surrender in May and Japan's in September." },
            { t: "What was the Industrial Revolution?", o: ["A political revolution", "The transition from agrarian to industrial economies (1760-1840)", "A scientific theory", "A religious reform"], c: 1, k: "Economic History", e: "The Industrial Revolution transformed manufacturing with machines, factories, and urbanization." },
            { t: "Who wrote the Declaration of Independence?", o: ["George Washington", "Benjamin Franklin", "Thomas Jefferson", "James Madison"], c: 2, k: "American History", e: "Thomas Jefferson was the primary author of the Declaration of Independence." },
            { t: "What was the Magna Carta?", o: ["A religious text", "A 1215 charter limiting the English king's power and establishing rights", "A trade agreement", "A peace treaty"], c: 1, k: "Constitutional History", e: "The Magna Carta (1215) limited royal authority and established principles of due process and rule of law." },
            { t: "What civilization invented democracy?", o: ["Romans", "Egyptians", "Greeks (Athens)", "Persians"], c: 2, k: "Political History", e: "Ancient Athens developed the first known democracy around 508 BC under Cleisthenes." },
            { t: "What was the Black Death?", o: ["A war", "A plague pandemic that killed about 1/3 of Europe's population (1347-1351)", "A famine", "An earthquake"], c: 1, k: "Medieval History", e: "The Black Death (bubonic plague) killed 25-50 million Europeans in the 14th century." },
            { t: "Who was Mahatma Gandhi?", o: ["A Chinese emperor", "Leader of India's non-violent independence movement", "A Japanese samurai", "A Roman general"], c: 1, k: "Modern History", e: "Gandhi led India's independence from British rule through non-violent civil disobedience." },
            { t: "What was the French Revolution?", o: ["A renaissance movement", "A revolution overthrowing the monarchy in France (1789-1799)", "A colonial war", "A religious reformation"], c: 1, k: "European History", e: "The French Revolution ended absolute monarchy and established republican ideals." },
            { t: "Who built the Great Wall of China?", o: ["The Romans", "Various Chinese dynasties over centuries", "The Mongols", "The Japanese"], c: 1, k: "Chinese History", e: "Multiple dynasties built the Great Wall over 2,000+ years, mainly to protect against northern invasions." },
            { t: "What was the Holocaust?", o: ["A natural disaster", "The systematic genocide of 6 million Jews by Nazi Germany", "A war battle", "A pandemic"], c: 1, k: "World War II", e: "The Holocaust was the Nazi regime's systematic persecution and murder of 6 million Jewish people." },
            { t: "Who was Alexander the Great?", o: ["A Roman emperor", "A Macedonian king who created one of the largest empires in ancient history", "An Egyptian pharaoh", "A Greek philosopher"], c: 1, k: "Ancient History", e: "Alexander III of Macedon conquered territories from Greece to northwestern India by age 30." },
            { t: "What was apartheid?", o: ["A type of government", "A system of racial segregation in South Africa (1948-1994)", "A trade policy", "A military alliance"], c: 1, k: "Modern History", e: "Apartheid was a legal system of racial discrimination enforced by South Africa's white minority government." },
            { t: "When was the United Nations founded?", o: ["1918", "1939", "1945", "1950"], c: 2, k: "International Relations", e: "The UN was founded on October 24, 1945, after WWII to prevent future conflicts." },
            { t: "What was the Roman Republic?", o: ["A monarchy", "A government system where elected officials ruled Rome (509-27 BC)", "An empire", "A democracy"], c: 1, k: "Roman History", e: "The Roman Republic featured elected senators and consuls, lasting nearly 500 years before becoming an empire." },
            { t: "Who was Nelson Mandela?", o: ["A Nigerian king", "Anti-apartheid leader who became South Africa's first Black president", "A Kenyan runner", "A Ghanaian politician"], c: 1, k: "African History", e: "Mandela spent 27 years imprisoned before becoming South Africa's first democratically elected president in 1994." },
            { t: "What was the Enlightenment?", o: ["A religious revival", "An intellectual movement emphasizing reason and individual rights (17th-18th century)", "An artistic movement", "A scientific theory"], c: 1, k: "Intellectual History", e: "The Enlightenment championed reason, science, and individual liberty over tradition and absolute authority." },
            { t: "What event triggered WWII?", o: ["Assassination of Franz Ferdinand", "Germany's invasion of Poland (1939)", "Bombing of Pearl Harbor", "Russian Revolution"], c: 1, k: "World War II", e: "Germany's invasion of Poland on September 1, 1939, triggered Britain and France to declare war." },
            { t: "What was the Ottoman Empire?", o: ["A Chinese dynasty", "A vast empire centered in modern Turkey (1299-1922)", "A Roman province", "A Greek city-state"], c: 1, k: "World History", e: "The Ottoman Empire spanned southeastern Europe, western Asia, and northern Africa for over 600 years." },
        ],
        2: [
            { t: "What treaty ended the Thirty Years' War and established state sovereignty?", o: ["Treaty of Versailles", "Peace of Westphalia", "Treaty of Utrecht", "Treaty of Ghent"], c: 1, k: "International Relations", e: "The Peace of Westphalia (1648) established Westphalian sovereignty — independent nation-states." },
            { t: "Who led elephants across the Alps in the Second Punic War?", o: ["Hannibal Barca", "Hamilcar Barca", "Scipio Africanus", "Hasdrubal"], c: 0, k: "Punic Wars", e: "Hannibal Barca led the audacious crossing of the Alps with war elephants to invade Italy." },
            { t: "What was the main purpose of the Meiji Restoration?", o: ["Restore Shogunate", "Rapidly modernize and industrialize Japan under Imperial rule", "Expel all foreign trade", "Become a republic"], c: 1, k: "Japanese History", e: "The Meiji Restoration (1868) launched Japan's rapid modernization, industrialization, and military reform." },
            { t: "Which 1066 battle led to the Norman conquest of England?", o: ["Waterloo", "Hastings", "Agincourt", "Stamford Bridge"], c: 1, k: "English History", e: "The Battle of Hastings on October 14, 1066, established William the Conqueror as King of England." },
            { t: "What was the main cause of the American Civil War?", o: ["Taxation", "Slavery and states' rights", "Foreign invasion", "Religious conflict"], c: 1, k: "American History", e: "The Civil War (1861-1865) was primarily caused by disputes over slavery and states' rights." },
            { t: "Who was Genghis Khan?", o: ["A Chinese emperor", "The founder of the Mongol Empire, the largest contiguous land empire", "A Persian king", "An Indian ruler"], c: 1, k: "Mongol History", e: "Genghis Khan (c. 1162-1227) united Mongol tribes and conquered vast territories from China to Eastern Europe." },
            { t: "What was the Reformation?", o: ["An economic policy", "A 16th-century religious movement splitting Western Christianity", "A political revolution", "A scientific discovery"], c: 1, k: "Religious History", e: "The Reformation, initiated by Martin Luther in 1517, challenged Catholic Church practices and led to Protestantism." },
            { t: "What was the significance of the Rosetta Stone?", o: ["A religious artifact", "It enabled decipherment of Egyptian hieroglyphics (three scripts, same text)", "A building material", "A weapon"], c: 1, k: "Archaeology", e: "The Rosetta Stone (196 BC) bore the same text in hieroglyphics, Demotic, and Greek, enabling decipherment." },
            { t: "What was the Treaty of Versailles?", o: ["Ended WWI and imposed harsh terms on Germany", "Ended WWII", "Established NATO", "Created the EU"], c: 0, k: "World War I", e: "The 1919 Treaty of Versailles ended WWI, forcing Germany to accept blame, pay reparations, and disarm." },
            { t: "What was the Scramble for Africa?", o: ["An African marathon", "European colonization and partition of Africa (1881-1914)", "An African trade network", "A migration pattern"], c: 1, k: "Colonial History", e: "European powers rapidly colonized and divided Africa at the Berlin Conference (1884-85) and after." },
            { t: "Who was Confucius?", o: ["A Japanese shogun", "A Chinese philosopher whose teachings shaped East Asian culture for millennia", "An Indian monk", "A Korean king"], c: 1, k: "Chinese Philosophy", e: "Confucius (551-479 BC) taught ethics, social harmony, and proper governance that deeply influenced East Asia." },
            { t: "What was the Glorious Revolution?", o: ["French Revolution", "The 1688 overthrow of James II, establishing constitutional monarchy in England", "American Revolution", "Russian Revolution"], c: 1, k: "English History", e: "The Glorious Revolution (1688) replaced James II with William and Mary, strengthening Parliament's power." },
            { t: "What caused the fall of the Roman Empire?", o: ["A single battle", "Multiple factors: invasions, economic decline, political instability, military overextension", "Natural disaster", "A plague"], c: 1, k: "Ancient History", e: "Rome's fall (476 AD) resulted from barbarian invasions, corruption, economic crisis, and military weakness." },
            { t: "What was the Bolshevik Revolution?", o: ["A French revolt", "The 1917 Russian revolution establishing communist government under Lenin", "An American uprising", "A Chinese revolution"], c: 1, k: "Russian History", e: "The October 1917 Bolshevik Revolution overthrew the Provisional Government, establishing Soviet power." },
            { t: "What was the significance of the printing press?", o: ["It was a weapon", "Gutenberg's press (c. 1440) revolutionized information spread and literacy", "It was a type of cloth", "It pressed coins"], c: 1, k: "Technology History", e: "Gutenberg's movable-type printing press democratized knowledge and fueled the Reformation and Renaissance." },
            { t: "What was the Partition of India?", o: ["Division of India into India and Pakistan along religious lines (1947)", "A trade agreement", "A military alliance", "A colonial policy"], c: 0, k: "South Asian History", e: "The 1947 Partition divided British India into Hindu-majority India and Muslim-majority Pakistan." },
            { t: "Who was Charlemagne?", o: ["A French revolutionary", "The 'Father of Europe' who united much of Western Europe as Holy Roman Emperor", "A British king", "A Spanish explorer"], c: 1, k: "Medieval History", e: "Charlemagne (742-814) united much of Western Europe and was crowned Emperor by the Pope in 800 AD." },
            { t: "What was the Cuban Missile Crisis?", o: ["A trade embargo", "A 1962 standoff between USA and USSR over nuclear missiles in Cuba", "A Cuban revolution", "A naval battle"], c: 1, k: "Cold War", e: "The 13-day 1962 crisis brought the world closest to nuclear war before diplomatic resolution." },
            { t: "What was the Opium Wars?", o: ["Wars in India", "Conflicts between China and Britain over opium trade (1839-1860)", "Internal Chinese wars", "African colonial wars"], c: 1, k: "Chinese History", e: "The Opium Wars resulted in unequal treaties, forcing China to open ports and cede Hong Kong to Britain." },
            { t: "What was the Marshall Plan?", o: ["A military strategy", "US economic aid program to rebuild Western Europe after WWII", "A space program", "A trade agreement"], c: 1, k: "Post-WWII History", e: "The Marshall Plan (1948-1952) provided $13 billion in US aid to reconstruct war-torn Europe." },
        ],
        3: [
            { t: "What was the Congress of Vienna?", o: ["A music festival", "A 1814-1815 conference that redrew European borders after Napoleon's defeat", "A trade summit", "A religious council"], c: 1, k: "European Diplomacy", e: "The Congress of Vienna sought to restore European order and balance of power after the Napoleonic Wars." },
            { t: "What was the significance of the Battle of Thermopylae?", o: ["A Roman victory", "300 Spartans held off Persian forces, becoming a symbol of sacrifice and valor", "A naval battle", "A medieval siege"], c: 1, k: "Ancient Greece", e: "In 480 BC, King Leonidas's small force delayed Xerxes' massive Persian army at the narrow pass of Thermopylae." },
            { t: "What was the Hundred Years' War?", o: ["A 100-day conflict", "A series of conflicts (1337-1453) between England and France over succession", "A war between Russia and China", "A civil war in Spain"], c: 1, k: "Medieval Warfare", e: "The Hundred Years' War featured major battles like Crécy and Agincourt, eventually won by France." },
            { t: "What was the significance of the Code of Hammurabi?", o: ["A religious text", "One of the earliest written legal codes from Babylonia (~1754 BC)", "A mathematical treatise", "A medical manual"], c: 1, k: "Ancient Law", e: "Hammurabi's Code established 'an eye for an eye' justice — one of the earliest comprehensive legal systems." },
            { t: "What was the Taiping Rebellion?", o: ["A Japanese revolt", "A massive Chinese civil war (1850-1864) that killed 20-30 million people", "A Korean uprising", "An Indian mutiny"], c: 1, k: "Chinese History", e: "The Taiping Rebellion was one of the bloodiest conflicts in history, led by Hong Xiuquan against the Qing Dynasty." },
            { t: "What was the significance of the Battle of Stalingrad?", o: ["First battle of WWI", "The turning point of WWII's Eastern Front, resulting in a decisive Soviet victory", "A naval engagement", "An air battle"], c: 1, k: "World War II", e: "Stalingrad (1942-43) was a devastating German defeat that shifted the war's momentum to the Soviets." },
            { t: "What was the Reconquista?", o: ["A Renaissance movement", "The centuries-long Christian campaign to recapture the Iberian Peninsula from Muslim Moors", "A colonial expedition", "A trade route"], c: 1, k: "Medieval Spain", e: "The Reconquista (722-1492) gradually reclaimed Iberian territories, ending with Granada's fall in 1492." },
            { t: "What was the significance of the Haitian Revolution?", o: ["A minor revolt", "The only successful slave revolution, creating the first free black republic (1804)", "A French colonial war", "A naval battle"], c: 1, k: "Revolutionary History", e: "The Haitian Revolution (1791-1804) was the most successful slave rebellion in history." },
            { t: "What was the Dreyfus Affair?", o: ["A banking scandal", "A political scandal in France involving false accusations of treason against a Jewish officer", "A military battle", "A colonial dispute"], c: 1, k: "French History", e: "The Dreyfus Affair (1894-1906) exposed anti-Semitism and divided France, eventually leading to Dreyfus's exoneration." },
            { t: "What was the Sykes-Picot Agreement?", o: ["A trade deal", "A secret 1916 agreement dividing Ottoman territories between Britain and France", "A peace treaty", "A naval pact"], c: 1, k: "Middle Eastern History", e: "Sykes-Picot secretly drew borders in the Middle East, shaping conflicts that persist today." },
        ],
        4: [
            { t: "What was the significance of the Peace of Augsburg?", o: ["Ended WWI", "Established 'cuius regio, eius religio' (1555) — ruler chooses religion of their territory", "Created the UN", "Started the Reformation"], c: 1, k: "Reformation History", e: "The Peace of Augsburg allowed German princes to choose Lutheranism or Catholicism for their territories." },
            { t: "What were the Enclosure Acts?", o: ["Laws about prisons", "Laws consolidating common lands into private property, displacing rural workers to cities", "Trade regulations", "Military laws"], c: 1, k: "Economic History", e: "Enclosure Acts (18th-19th century) privatized common lands, fueling urbanization and the Industrial Revolution." },
            { t: "What was the Truman Doctrine?", o: ["A nuclear strategy", "A 1947 policy committing the US to containing Soviet expansion worldwide", "A trade agreement", "A space program"], c: 1, k: "Cold War Policy", e: "The Truman Doctrine pledged American support for nations threatened by Soviet expansionism." },
            { t: "What was the significance of the Edict of Nantes?", o: ["Ended the Roman Empire", "Granted religious tolerance to French Protestants (Huguenots) in 1598", "Started the Crusades", "Created the Vatican"], c: 1, k: "French Religious History", e: "Henry IV's Edict of Nantes granted substantial rights to Huguenots, ending the French Wars of Religion." },
            { t: "What was the Zimmermann Telegram?", o: ["A peace proposal", "A 1917 secret German message proposing a Mexican alliance against the US, helping draw America into WWI", "A trade offer", "A military order"], c: 1, k: "World War I", e: "The intercepted telegram's revelation outraged Americans and contributed to the US entering WWI." },
            { t: "What was the impact of the Columbian Exchange?", o: ["Only positive effects", "The widespread transfer of plants, animals, diseases, and culture between the Americas and the Old World", "A financial trade only", "Limited to Europe"], c: 1, k: "Colonial History", e: "The Columbian Exchange transformed diets, economies, and populations globally — but also brought devastating diseases." },
        ]
    }
};

// ==================== QUIZ QUESTION GENERATOR ====================
function generateQuizQuestions(subject, quizNumber) {
    const bank = QUIZ_BANKS[subject];
    if (!bank) return [];

    // Map quiz number (1-40) to difficulty tier (1-4)
    let tier;
    if (quizNumber <= 10) tier = 1;
    else if (quizNumber <= 20) tier = 2;
    else if (quizNumber <= 30) tier = 3;
    else tier = 4;

    // Collect questions from the appropriate tier and adjacent tiers
    let pool = [];
    
    // Primary tier questions
    if (bank[tier]) pool = pool.concat(bank[tier]);
    
    // Blend in some questions from adjacent tier for variety
    if (tier > 1 && bank[tier - 1]) {
        pool = pool.concat(bank[tier - 1].slice(0, 15));
    }
    if (tier < 4 && bank[tier + 1]) {
        pool = pool.concat(bank[tier + 1].slice(0, 10));
    }

    // Use seeded RNG for deterministic quiz content
    const seed = hashCode(subject + '_quiz_' + quizNumber);
    const rng = new SeededRNG(seed);

    // Shuffle and pick 50 questions (or all if pool < 50)
    const shuffled = rng.shuffle(pool);
    const selected = shuffled.slice(0, 50);

    // Convert compact format to full format
    return selected.map(q => ({
        text: q.t,
        options: [...q.o],
        correct: q.c,
        concept: q.k,
        explanation: q.e
    }));
}

function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
}

function getDifficultyLabel(quizNumber) {
    if (quizNumber <= 5) return 'Beginner';
    if (quizNumber <= 10) return 'Foundation';
    if (quizNumber <= 15) return 'Developing';
    if (quizNumber <= 20) return 'Intermediate';
    if (quizNumber <= 25) return 'Proficient';
    if (quizNumber <= 30) return 'Advanced';
    if (quizNumber <= 35) return 'Expert';
    return 'Mastery';
}

function getDifficultyTier(quizNumber) {
    if (quizNumber <= 5) return 1;
    if (quizNumber <= 10) return 2;
    if (quizNumber <= 15) return 3;
    if (quizNumber <= 20) return 4;
    if (quizNumber <= 25) return 5;
    if (quizNumber <= 30) return 6;
    if (quizNumber <= 35) return 7;
    return 8;
}

// ==================== APP INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();
    renderAll();
});

function initApp() {
    document.body.setAttribute('data-theme', state.theme);

    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    const dateStr = new Date().toLocaleDateString('en-US', options);
    document.getElementById('planner-date-string').innerText = `Planner | ${dateStr}`;

    addMessageToUI('assistant', state.chatHistory[state.chatMode][0].text);
    renderSuggestionChips();
    initPlannerChat();
    renderTodos();
    renderCalendar();

    const savedKey = localStorage.getItem('aethera_gemini_key');
    if (savedKey) {
        state.apiKey = savedKey;
        document.getElementById('gemini-api-key-input').value = savedKey;
        document.getElementById('api-status-text').className = "api-status-box success-status";
        document.getElementById('api-status-text').innerText = "✅ API Key Connected. Running on Live Gemini Models.";
    }
}

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    document.getElementById('nav-planner').addEventListener('click', () => switchPanel('planner'));
    document.getElementById('nav-chat').addEventListener('click', () => switchPanel('chat'));
    document.getElementById('nav-quiz').addEventListener('click', () => switchPanel('quiz'));

    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    document.getElementById('open-settings-btn').addEventListener('click', () => openModal('modal-settings'));
    document.getElementById('modal-settings-close').addEventListener('click', () => closeModal('modal-settings'));
    document.getElementById('modal-settings-save').addEventListener('click', saveSettings);
    document.getElementById('modal-settings-clear').addEventListener('click', clearSettings);

    document.getElementById('btn-open-scheduler').addEventListener('click', () => openModal('modal-schedule'));
    document.getElementById('modal-schedule-close').addEventListener('click', () => closeModal('modal-schedule'));
    document.getElementById('btn-schedule-cancel').addEventListener('click', () => closeModal('modal-schedule'));
    document.getElementById('schedule-form').addEventListener('submit', (e) => { e.preventDefault(); addCalendarEvent(); });

    document.querySelectorAll('.timer-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.timer-mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            setTimerMode(parseInt(btn.getAttribute('data-minutes')), btn.innerText);
        });
    });
    document.getElementById('timer-toggle-btn').addEventListener('click', toggleTimer);
    document.getElementById('timer-reset-btn').addEventListener('click', resetTimer);

    document.getElementById('todo-form').addEventListener('submit', (e) => { e.preventDefault(); addTodoItem(); });

    document.getElementById('chat-send-btn').addEventListener('click', handleUserChatMessage);
    document.getElementById('chat-textarea').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleUserChatMessage(); }
    });

    document.getElementById('grammar-banner-close').addEventListener('click', () => {
        document.getElementById('grammar-banner').style.display = 'none';
    });

    // Quiz Config
    document.querySelectorAll('.subject-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.subject-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            state.quiz.selectedSubject = card.getAttribute('data-subject');
            renderQuizGrid();
        });
    });

    document.getElementById('btn-next-question').addEventListener('click', handleNextQuestion);
    document.getElementById('btn-quit-quiz').addEventListener('click', quitQuizSession);
    document.getElementById('btn-results-reset').addEventListener('click', resetQuizConfigView);
    document.getElementById('btn-sync-weaknesses').addEventListener('click', syncWeaknessesToPlanner);

    document.getElementById('btn-send-planner-chat').addEventListener('click', handleUserPlannerChatMessage);
    document.getElementById('planner-chat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); handleUserPlannerChatMessage(); }
    });
}

// ==================== NAVIGATION & THEME ====================
function switchPanel(panelName) {
    state.activePanel = panelName;
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`nav-${panelName}`).classList.add('active');
    document.querySelectorAll('.content-panel').forEach(panel => panel.classList.remove('active'));
    document.getElementById(`panel-${panelName}`).classList.add('active');
    if (panelName === 'quiz') renderQuizGrid();
}

function toggleTheme() {
    state.theme = state.theme === 'black' ? 'white' : 'black';
    document.body.setAttribute('data-theme', state.theme);
    localStorage.setItem('aethera_theme', state.theme);
}

// ==================== POMODORO FOCUS TIMER ====================
function setTimerMode(mins, mode) {
    state.timer.minutes = mins; state.timer.seconds = 0; state.timer.initialMinutes = mins; state.timer.mode = mode;
    if (state.timer.isActive) { clearInterval(state.timer.intervalId); state.timer.isActive = false; document.getElementById('timer-toggle-btn').innerText = 'Start Focus'; }
    updateTimerUI();
}

function toggleTimer() {
    const btn = document.getElementById('timer-toggle-btn');
    if (state.timer.isActive) {
        clearInterval(state.timer.intervalId); state.timer.isActive = false; btn.innerText = 'Resume Focus';
        document.getElementById('timer-state-label').innerText = 'Paused';
    } else {
        state.timer.isActive = true; btn.innerText = 'Pause Focus';
        document.getElementById('timer-state-label').innerText = state.timer.mode.toUpperCase();
        state.timer.intervalId = setInterval(() => {
            if (state.timer.seconds === 0) {
                if (state.timer.minutes === 0) {
                    clearInterval(state.timer.intervalId); state.timer.isActive = false; btn.innerText = 'Start Focus';
                    document.getElementById('timer-state-label').innerText = 'Finished'; triggerAlertSound();
                    if (state.timer.mode === 'Focus') {
                        let hours = parseFloat(document.getElementById('stat-pomodoros').innerText) || 0.0;
                        hours += (state.timer.initialMinutes / 60);
                        document.getElementById('stat-pomodoros').innerText = hours.toFixed(1) + 'h';
                    }
                    return;
                }
                state.timer.minutes--; state.timer.seconds = 59;
            } else { state.timer.seconds--; }
            updateTimerUI();
        }, 1000);
    }
}

function resetTimer() {
    clearInterval(state.timer.intervalId); state.timer.isActive = false;
    state.timer.minutes = state.timer.initialMinutes; state.timer.seconds = 0;
    document.getElementById('timer-toggle-btn').innerText = 'Start Focus';
    document.getElementById('timer-state-label').innerText = 'Ready'; updateTimerUI();
}

function updateTimerUI() {
    const m = String(state.timer.minutes).padStart(2, '0');
    const s = String(state.timer.seconds).padStart(2, '0');
    document.getElementById('timer-digits').innerText = `${m}:${s}`;
    const total = state.timer.initialMinutes * 60;
    const remaining = (state.timer.minutes * 60) + state.timer.seconds;
    const frac = total > 0 ? (remaining / total) : 0;
    document.getElementById('pomodoro-progress').style.strokeDashoffset = 578.05 - (frac * 578.05);
}

function triggerAlertSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(660, ctx.currentTime); gain.gain.setValueAtTime(0.2, ctx.currentTime);
        osc.start(); osc.stop(ctx.currentTime + 0.3);
    } catch(e) { console.log('Chime fail', e); }
}

// ==================== PLANNER TODOS ====================
function renderTodos() {
    const list = document.getElementById('todo-list-container'); list.innerHTML = '';
    if (state.todos.length === 0) {
        list.innerHTML = `<li class="todo-item" style="color:var(--text-muted);justify-content:center;">All milestones cleared!</li>`;
        document.getElementById('todo-pct').innerText = '0%'; document.getElementById('todo-progress-fill').style.width = '0%'; updatePendingGoalsStat(); return;
    }
    let completed = 0;
    state.todos.forEach((todo, index) => {
        if (todo.completed) completed++;
        const li = document.createElement('li'); li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
        const catEmojis = { Science: '🧬', Mathematics: '📐', Programming: '💻', History: '🏛️', General: '🌱' };
        li.innerHTML = `<div class="todo-item-left" onclick="toggleTodo(${index})"><span class="todo-checkbox"></span><span class="todo-text">${catEmojis[todo.category] || '🌱'} ${todo.text}</span></div><button class="todo-delete-btn" onclick="deleteTodo(${index})">&times;</button>`;
        list.appendChild(li);
    });
    const pct = Math.round((completed / state.todos.length) * 100);
    document.getElementById('todo-pct').innerText = `${pct}%`; document.getElementById('todo-progress-fill').style.width = `${pct}%`; updatePendingGoalsStat();
}

function addTodoItem() {
    const input = document.getElementById('todo-input'); const text = input.value.trim(); if (!text) return;
    state.todos.push({ text, category: document.getElementById('todo-category').value, completed: false });
    localStorage.setItem('aethera_todos', JSON.stringify(state.todos)); input.value = ''; renderTodos();
}

window.toggleTodo = function(idx) { if (state.todos[idx]) { state.todos[idx].completed = !state.todos[idx].completed; localStorage.setItem('aethera_todos', JSON.stringify(state.todos)); renderTodos(); } };
window.deleteTodo = function(idx) { if (state.todos[idx]) { state.todos.splice(idx, 1); localStorage.setItem('aethera_todos', JSON.stringify(state.todos)); renderTodos(); } };
function updatePendingGoalsStat() { document.getElementById('stat-tasks').innerText = state.todos.filter(t => !t.completed).length; }

// ==================== CALENDAR ====================
function renderCalendar() {
    const list = document.getElementById('calendar-list-container'); list.innerHTML = '';
    if (state.calendarEvents.length === 0) { list.innerHTML = `<div class="calendar-event" style="justify-content:center;color:var(--text-muted);">No study blocks yet.</div>`; return; }
    state.calendarEvents.sort((a,b) => new Date(a.date+'T'+a.time) - new Date(b.date+'T'+b.time));
    state.calendarEvents.forEach(evt => {
        const div = document.createElement('div'); div.className = 'calendar-event';
        const tags = { exam: '🏆 EXAM', revision: '📝 REV', study: '🔬 STUDY', general: '🌱 GEN' };
        div.innerHTML = `<span class="calendar-event-time">${evt.date.substring(5)} @ ${evt.time}</span><div class="calendar-event-details"><span class="calendar-event-title">${evt.title}</span><span class="calendar-event-tag">${tags[evt.tag] || '📝 EVT'}</span></div><button class="todo-delete-btn" onclick="deleteCalendarEvent(${evt.id})" style="font-size:12px;">&times;</button>`;
        list.appendChild(div);
    });
    renderMiniCalendarDays();
}

function renderMiniCalendarDays() {
    const container = document.getElementById('calendar-days-container'); container.innerHTML = '';
    const date = new Date(); const year = date.getFullYear(); const month = date.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const shiftedStartIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    for(let i=0; i < shiftedStartIndex; i++) { const cell = document.createElement('div'); cell.className = 'calendar-day-cell'; cell.style.opacity = '0'; container.appendChild(cell); }
    const todayNum = date.getDate();
    for (let day=1; day <= totalDays; day++) {
        const cell = document.createElement('div'); cell.className = 'calendar-day-cell'; cell.innerText = day;
        if (day === todayNum) cell.classList.add('current-day');
        const cellDate = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        if (state.calendarEvents.some(e => e.date === cellDate)) cell.classList.add('has-events');
        cell.addEventListener('click', () => { document.getElementById('event-date').value = cellDate; openModal('modal-schedule'); });
        container.appendChild(cell);
    }
}

function addCalendarEvent() {
    const title = document.getElementById('event-title').value.trim();
    const date = document.getElementById('event-date').value; const time = document.getElementById('event-time').value;
    if (!title || !date || !time) return;
    state.calendarEvents.push({ id: Date.now(), title, date, time, tag: document.getElementById('event-tag').value });
    localStorage.setItem('aethera_events', JSON.stringify(state.calendarEvents));
    document.getElementById('schedule-form').reset(); closeModal('modal-schedule'); renderCalendar();
}

window.deleteCalendarEvent = function(id) {
    const idx = state.calendarEvents.findIndex(e => e.id === id);
    if (idx !== -1) { state.calendarEvents.splice(idx, 1); localStorage.setItem('aethera_events', JSON.stringify(state.calendarEvents)); renderCalendar(); }
};

// ==================== CHAT MESSAGING ====================
function appendChatMessage(containerId, sender, text) {
    const container = document.getElementById(containerId); if (!container) return;
    const msgDiv = document.createElement('div'); msgDiv.className = `chat-message ${sender}`;
    if (sender === 'assistant') {
        let html = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, code) => `<pre><code class="language-${lang}">${code.trim()}</code></pre>`);
        html = html.replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>');
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\n/g, '<br>'); msgDiv.innerHTML = html;
    } else { msgDiv.textContent = text; }
    container.appendChild(msgDiv); container.scrollTop = container.scrollHeight;
}
function addMessageToUI(sender, text) { appendChatMessage('chat-messages-container', sender, text); }
function addPlannerMessageToUI(sender, text) { appendChatMessage('planner-chat-messages', sender, text); }

// ==================== PLANNER CHATBOT ====================
function initPlannerChat() { renderPlannerChat(); renderPlannerSuggestions(); }
function renderPlannerChat() {
    const container = document.getElementById('planner-chat-messages'); if (!container) return; container.innerHTML = '';
    state.plannerChatHistory.forEach(m => addPlannerMessageToUI(m.sender, m.text));
}
function renderPlannerSuggestions() {
    const container = document.getElementById('planner-chat-suggestions'); if (!container) return; container.innerHTML = '';
    ['Show me a 7-day study routine', 'How to construct a study schedule?', 'Explain spaced repetition schedule'].forEach(text => {
        const btn = document.createElement('button'); btn.className = 'suggestion-chip'; btn.innerText = text;
        btn.addEventListener('click', () => { document.getElementById('planner-chat-input').value = text; handleUserPlannerChatMessage(); });
        container.appendChild(btn);
    });
}

function handleUserPlannerChatMessage() {
    const input = document.getElementById('planner-chat-input'); const text = input.value.trim(); if (!text) return;
    state.plannerChatHistory.push({ sender: 'user', text }); addPlannerMessageToUI('user', text); input.value = '';
    if (!isPlanningRelated(text)) { setTimeout(() => { const r = "I am the Planning Assistant and can only help with study routines, goals, and productivity. For academic queries, please use the AI Chat Room."; state.plannerChatHistory.push({ sender: 'assistant', text: r }); addPlannerMessageToUI('assistant', r); }, 500); return; }
    if (state.apiKey) { fetchPlannerGeminiAIResponse(text); } else { setTimeout(() => { const r = getOfflinePlannerResponse(text); state.plannerChatHistory.push({ sender: 'assistant', text: r }); addPlannerMessageToUI('assistant', r); }, 500); }
}

function isPlanningRelated(query) {
    const q = query.toLowerCase();
    return ['plan','schedule','routine','calendar','todo','task','event','goal','timetable','study block','organize','hour','week','day','time management','prioritize','tracker','milestone','focus','pomodoro','revision','prep','manage','productivity','spaced repetition','active recall','checklist'].some(w => q.includes(w));
}

function getOfflinePlannerResponse(query) {
    const q = query.toLowerCase();
    if (q.includes('routine') || q.includes('7-day')) return `**Planner AI | Spaced Revision Routine**\n\nHere is a 7-day cyclical template:\n\n- **Days 1–3 (Deep Input):** Extract concepts and map notes. Target difficult tasks in 25-minute Pomodoro intervals.\n- **Days 4–5 (Active Retrieval):** Close books. Complete Subject Quizzes to force active memory recovery.\n- **Days 6–7 (Weakness Integration):** Review quiz errors. Click 'Sync to Planner' to map weaknesses to the timetable.`;
    if (q.includes('schedule') || q.includes('construct')) return `**Planner AI | High-Performance Study Schedule**\n\n1. **Pillar Sorting:** Divide syllabus into 4 core modules.\n2. **Timeline Allocation:** Set completion milestones in the Checklist.\n3. **Testing Checkpoints:** Add Event blocks in the calendar for self-assessments.`;
    if (q.includes('spaced') || q.includes('repetition')) return `**Planner AI | Spaced Repetition Guidelines**\n\nReview at increasing intervals:\n- **Review 1:** 1 day after learning.\n- **Review 2:** 3 days.\n- **Review 3:** 7 days.\n- **Review 4:** 14 days.\n\nUse our focus timer and checklist to track these.`;
    if (q.includes('pomodoro') || q.includes('focus')) return `**Planner AI | Pomodoro Focus Strategy**\n\n- **Work Block:** 25 minutes strict focus.\n- **Rest Block:** 5 minutes rest.\n- **Long Break:** After 4 cycles, take 15-30 minutes.\n\nUse our Focus Timer above!`;
    if (q.includes('goal') || q.includes('milestone')) return `**Planner AI | Goal Setting Framework**\n\n- **S.M.A.R.T. Goals:** Specific, Measurable, Achievable, Relevant, Time-bound.\n- **Example:** 'Complete 3 algebra quiz sets by Sunday at 5 PM'.`;
    return `I am your Planner Assistant. I can help you draft study plans, structure your day, or set milestones. Ask me 'Show me a 7-day study routine' to start!`;
}

async function fetchPlannerGeminiAIResponse(userText) {
    const key = state.apiKey;
    const modelUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
    try {
        const response = await fetch(modelUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: `You are the Aethera Planner AI. Help with study schedules, goals, time management only. Refuse academic topics. Student: "${state.userName || 'Student'}". Answer concisely with bullet points.\n\nUser: ${userText}` }] }] }) });
        const data = await response.json(); const reply = data.candidates[0].content.parts[0].text;
        state.plannerChatHistory.push({ sender: 'assistant', text: reply }); addPlannerMessageToUI('assistant', reply);
    } catch(err) { console.error('Gemini Planner error:', err); const fallback = `⚠️ API failed. Offline response:\n\n` + getOfflinePlannerResponse(userText); addPlannerMessageToUI('assistant', fallback); }
}

// ==================== AI CHAT ROOM (ENHANCED) ====================
function renderSuggestionChips() {
    const container = document.getElementById('chat-suggestions'); container.innerHTML = '';
    ['Explain how photosynthesis works', 'What is quantum entanglement?', 'Write a binary search in Python', 'Explain the French Revolution', 'Tell me a joke'].forEach(text => {
        const btn = document.createElement('button'); btn.className = 'suggestion-chip'; btn.innerText = text;
        btn.addEventListener('click', () => { document.getElementById('chat-textarea').value = text; handleUserChatMessage(); });
        container.appendChild(btn);
    });
}

function checkGrammarAndGreet(inputStr) {
    const cleanStr = inputStr.trim().replace(/[.,\/#!$%\^&\*;:{}=\-_\x60~()?]/g,"");
    const badPattern1 = /\bmy\s+([a-zA-Z]+)\s+name\b/i; const badPattern2 = /\bhello\s+my\s+([a-zA-Z]+)\s+name\b/i;
    const goodPattern1 = /\bmy\s+name\s+is\s+([a-zA-Z]+)\b/i; const goodPattern2 = /\bi\s+am\s+([a-zA-Z]+)\b/i; const goodPattern3 = /\bi'm\s+([a-zA-Z]+)\b/i;
    let parsedName = null, correctionNeeded = false, originalPhrase = "";
    let match = inputStr.match(badPattern2) || inputStr.match(badPattern1);
    if (match) { const word = match[1]; const exclusions = ["first","last","user","middle","nick","full","own","real","happy","sad","good"]; if (!exclusions.includes(word.toLowerCase())) { parsedName = word; correctionNeeded = true; originalPhrase = match[0]; }
    } else {
        const helperExclusions = ["a","an","the","not","doing","studying","trying","going","writing","learning","thinking","reading","working","ready","happy","sad","tired","confused","stuck","planning","making","building","sure","here","there","just","already","also","still","busy","fine","good","great","bad","okay","ok","very","really","so","now","then","new","old","free","lost","smart"];
        let gMatch = inputStr.match(goodPattern1); if (!gMatch && cleanStr.split(/\s+/).length <= 4) gMatch = inputStr.match(goodPattern2) || inputStr.match(goodPattern3);
        if (gMatch) { const possibleName = gMatch[1]; if (!helperExclusions.includes(possibleName.toLowerCase())) parsedName = possibleName; }
    }
    if (parsedName) parsedName = parsedName.charAt(0).toUpperCase() + parsedName.slice(1).toLowerCase();
    return { name: parsedName, correctionNeeded, originalPhrase };
}

function handleUserChatMessage() {
    const textarea = document.getElementById('chat-textarea'); const text = textarea.value.trim(); if (!text) return;
    state.chatHistory.general.push({ sender: 'user', text }); addMessageToUI('user', text); textarea.value = '';
    const checkGrammar = checkGrammarAndGreet(text);
    if (checkGrammar.name) { state.userName = checkGrammar.name; localStorage.setItem('aethera_user_name', checkGrammar.name); }
    if (checkGrammar.correctionNeeded) {
        const banner = document.getElementById('grammar-banner');
        document.getElementById('grammar-banner-message').innerHTML = `You typed "<em>${checkGrammar.originalPhrase}</em>". The correct way: "<strong>My name is ${checkGrammar.name}</strong>" or "<strong>I am ${checkGrammar.name}</strong>".`;
        banner.style.display = 'flex';
    }
    if (state.apiKey) { fetchGeminiAIResponse(text); } else {
        setTimeout(() => { const reply = getSmartOfflineResponse(text, checkGrammar.name); state.chatHistory.general.push({ sender: 'assistant', text: reply }); addMessageToUI('assistant', reply); }, 400);
    }
}

async function fetchGeminiAIResponse(userText) {
    const key = state.apiKey;
    const modelUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
    try {
        const chatContext = state.chatHistory.general.slice(-10).map(m => `${m.sender === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n');
        const response = await fetch(modelUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: `You are Aethera, a friendly AI study assistant. Help with any topic — academic, creative, or casual. Be concise, use markdown formatting (**bold**, \`code\`, bullet points). Student name: "${state.userName || 'Student'}".\n\nConversation:\n${chatContext}\n\nUser: ${userText}\nAssistant:` }] }] }) });
        const data = await response.json(); const reply = data.candidates[0].content.parts[0].text;
        state.chatHistory.general.push({ sender: 'assistant', text: reply }); addMessageToUI('assistant', reply);
    } catch(err) {
        console.error('Gemini error:', err);
        const fallback = getSmartOfflineResponse(userText, null);
        state.chatHistory.general.push({ sender: 'assistant', text: fallback }); addMessageToUI('assistant', fallback);
    }
}

function getSmartOfflineResponse(query, detectedName) {
    const q = query.toLowerCase().trim();

    // Conversational responses
    if (q.match(/\b(hello|hi|hey|greetings)\b/i) && q.length < 30) return `Hello${detectedName ? ' ' + detectedName : ''}! How can I help you study today? Ask me about any subject — science, math, history, programming, and more!`;
    if (q.includes('who are you') || q.includes('your name')) return `I am **Aethera**, your AI Study Hub companion. I can explain academic concepts, run quizzes, plan your schedule, and track your performance!`;
    if (q.includes('what can you do') || (q.includes('help') && q.length < 20)) return `I can help with:\n\n1. **Explain any topic** — just ask naturally\n2. **Run quizzes** — go to Quiz Workspace\n3. **Plan studies** — use Planning Cockpit\n4. **Toggle themes** — Black & Gold or White & Yellow\n\nJust type any question!`;
    if (q.includes('thank') && q.length < 30) return `You're very welcome! What else would you like to learn?`;
    if ((q.includes('bye') || q.includes('goodbye')) && q.length < 20) return `Goodbye! Keep studying hard, and I'll be here when you need help!`;
    if (q.includes('joke') && q.length < 30) {
        const jokes = [`Why did the computer go to school? To get a byte to eat! 🤖`, `Why do programmers prefer dark mode? Because light attracts bugs! 🐛`, `What did DNA say to the other DNA? "Do these genes make me look fat?" 🧬`, `Why was the math book sad? It had too many problems! 📚`];
        return jokes[Math.floor(Math.random() * jokes.length)] + `\n\nWant to learn something? Ask me any question!`;
    }
    if (q.includes('how are you') && q.length < 25) return `I'm running at peak efficiency and ready to help you learn! What subject shall we explore?`;

    // Large knowledge base
    const KB = {
        'photosynthesis': `**Biology | Photosynthesis**\n\nPhotosynthesis converts sunlight into chemical energy.\n\n**Light Reactions** (thylakoid):\n1. Photosystem II splits water: \`2H2O → 4H+ + 4e- + O2\`\n2. Electrons travel through ETC, creating proton gradient\n3. ATP Synthase produces ATP\n4. Photosystem I reduces NADP+ to NADPH\n\n**Calvin Cycle** (stroma):\n- Uses ATP + NADPH to fix CO2 into glucose\n- Formula: \`6CO2 + 6H2O + light → C6H12O6 + 6O2\``,
        'mitochondria': `**Biology | Mitochondria — Cell Powerhouse**\n\n1. **Glycolysis** (cytoplasm): Glucose → 2 Pyruvate, net 2 ATP\n2. **Krebs Cycle** (matrix): Pyruvate → CO2, NADH/FADH2\n3. **Electron Transport Chain** (inner membrane): ~34 ATP\n\n**Total:** ~36-38 ATP per glucose\n\n**Fun fact:** Mitochondria have their own DNA!`,
        'dna': `**Biology | DNA**\n\n**Structure:** Double helix (Watson & Crick, 1953)\n- Sugar-phosphate backbone\n- Base pairs: **A-T**, **C-G**\n\n**Key Processes:**\n1. **Replication:** DNA → DNA (semiconservative)\n2. **Transcription:** DNA → mRNA\n3. **Translation:** mRNA → Protein\n\n**Central Dogma:** DNA → RNA → Protein`,
        'cell': `**Biology | Cell Structure**\n\n- **Nucleus:** Contains DNA\n- **Mitochondria:** Produces ATP\n- **ER:** Rough (protein), Smooth (lipid)\n- **Golgi:** Packages proteins\n- **Ribosome:** Translates mRNA to protein\n- **Cell Membrane:** Phospholipid bilayer\n\n**Plant extras:** cell wall, chloroplasts, central vacuole`,
        'evolution': `**Biology | Evolution**\n\n**Natural Selection (Darwin):**\n1. **Variation** exists in populations\n2. More offspring than can survive\n3. Favorable traits = better **fitness**\n4. Traits passed via **heredity**\n\n**Evidence:** Fossil record, homologous structures, DNA similarities, observed speciation`,
        'gravity': `**Physics | Gravity**\n\n**Newton's Law:** \`F = G × (m1 × m2) / r²\`\n- G = 6.674 × 10⁻¹¹ N⋅m²/kg²\n- g ≈ 9.8 m/s² on Earth\n\n**Einstein:** Gravity = curvature of spacetime\n**Galileo:** All objects fall at the same rate (ignoring air resistance)`,
        'newton': `**Physics | Newton's Laws**\n\n**1st Law (Inertia):** Objects resist changes in motion\n**2nd Law:** \`F = ma\`\n**3rd Law:** Every action has an equal and opposite reaction\n\nExample: Rocket pushes exhaust down → exhaust pushes rocket up`,
        'quantum': `**Physics | Quantum Mechanics**\n\n1. **Wave-Particle Duality:** Matter behaves as both waves and particles\n2. **Uncertainty Principle:** Cannot know exact position AND momentum\n3. **Superposition:** Quantum system in all possible states until measured\n4. **Entanglement:** Measuring one particle instantly affects another\n\n**Key equation:** Schrödinger equation\n**Applications:** Quantum computing, cryptography, MRI`,
        'electricity': `**Physics | Electricity**\n\n**Ohm's Law:** \`V = I × R\`\n- **V** = Voltage (Volts)\n- **I** = Current (Amperes)\n- **R** = Resistance (Ohms)\n\n**Circuits:** Series (same current) vs Parallel (same voltage)\n**Power:** \`P = V × I\` (Watts)`,
        'atom': `**Chemistry | Atomic Structure**\n\n- **Protons** (+ charge, nucleus)\n- **Neutrons** (neutral, nucleus)\n- **Electrons** (- charge, orbit)\n\n**Atomic Number** = protons\n**Mass Number** = protons + neutrons\n**Valence Electrons** = outermost shell electrons`,
        'periodic table': `**Chemistry | Periodic Table**\n\n- **Periods (rows):** Gain electron shells\n- **Groups (columns):** Same valence electrons\n\n**Key Groups:**\n- Group 1: Alkali Metals (very reactive)\n- Group 17: Halogens (reactive nonmetals)\n- Group 18: Noble Gases (stable)\n\n**Trends:** Electronegativity ↑→, Atomic radius ↓→`,
        'pythagorean': `**Math | Pythagorean Theorem**\n\n\`a² + b² = c²\` (c = hypotenuse)\n\n**Example:** a=3, b=4 → c=5\n**Common Triples:** (3,4,5), (5,12,13), (8,15,17)\n**Uses:** Distance formula, navigation, construction`,
        'algebra': `**Math | Algebra**\n\n- **Variables:** Letters for unknowns\n- **Equations:** \`2x + 3 = 11\` → x = 4\n- **Factoring:** \`x² + 5x + 6 = (x+2)(x+3)\`\n- **Quadratic Formula:** \`x = (-b ± √(b²-4ac)) / 2a\`\n- **FOIL:** (a+b)(c+d) = ac + ad + bc + bd`,
        'calculus': `**Math | Calculus**\n\n**Derivatives (rate of change):**\n- \`d/dx[xⁿ] = nxⁿ⁻¹\` (Power Rule)\n\n**Integrals (area under curve):**\n- \`∫xⁿ dx = xⁿ⁺¹/(n+1) + C\`\n\n**Fundamental Theorem:** Differentiation and integration are inverse operations`,
        'trigonometry': `**Math | Trigonometry**\n\n**SOH-CAH-TOA:**\n- sin(θ) = Opposite / Hypotenuse\n- cos(θ) = Adjacent / Hypotenuse\n- tan(θ) = Opposite / Adjacent\n\n**Identity:** \`sin²θ + cos²θ = 1\``,
        'javascript': `**Programming | JavaScript**\n\n- **Variables:** \`let x = 5; const y = 10;\`\n- **Functions:** \`const greet = (name) => "Hello " + name;\`\n- **Arrays:** \`[1,2,3].map(x => x*2) // [2,4,6]\`\n- **DOM:** \`document.getElementById('id')\`\n- **Async:** \`const data = await fetch(url)\``,
        'python': `**Programming | Python**\n\n- **Variables:** \`x = 5\` (no type needed)\n- **Lists:** \`nums = [1, 2, 3]\`\n- **Dicts:** \`person = {"name": "Ali"}\`\n- **Functions:** \`def greet(name): return f"Hello {name}"\`\n- **List comprehension:** \`[x**2 for x in range(5)]\``,
        'recursion': `**CS | Recursion**\n\nA function calls itself to solve smaller subproblems.\n\n**Structure:**\n1. **Base case:** When to stop\n2. **Recursive case:** Call self with smaller input\n\n**Example (Factorial):**\n\`function factorial(n) {\`\n\`  if (n <= 1) return 1;\`\n\`  return n * factorial(n - 1);\`\n\`}\``,
        'sorting': `**CS | Sorting Algorithms**\n\n- **Bubble Sort:** O(n²) — compare adjacent pairs\n- **Merge Sort:** O(n log n) — divide, sort, merge\n- **Quick Sort:** O(n log n) avg — pivot partition\n- **Selection Sort:** O(n²) — find minimum each pass`,
        'binary search': `**CS | Binary Search**\n\nSearches sorted array by halving search space each step.\n\n**Time Complexity:** O(log n)\n\n\`function binarySearch(arr, target) {\`\n\`  let lo = 0, hi = arr.length - 1;\`\n\`  while (lo <= hi) {\`\n\`    let mid = Math.floor((lo + hi) / 2);\`\n\`    if (arr[mid] === target) return mid;\`\n\`    else if (arr[mid] < target) lo = mid + 1;\`\n\`    else hi = mid - 1;\`\n\`  }\`\n\`  return -1;\`\n\`}\``,
        'world war': `**History | World Wars**\n\n**WWI (1914-1918):**\n- Trigger: Assassination of Archduke Franz Ferdinand\n- Features: Trench warfare, chemical weapons\n- Result: Treaty of Versailles\n\n**WWII (1939-1945):**\n- Trigger: Germany invades Poland\n- Key events: D-Day, Holocaust, Atomic bombs\n- Result: United Nations formed`,
        'french revolution': `**History | French Revolution (1789-1799)**\n\n**Causes:** Financial crisis, inequality, Enlightenment ideas\n\n**Key Events:**\n1. Storming of the Bastille (July 14, 1789)\n2. Declaration of Rights of Man\n3. Reign of Terror (Robespierre)\n4. Rise of Napoleon\n\n**Legacy:** End of absolute monarchy, inspired democracy worldwide`,
        'renaissance': `**History | Renaissance (14th-17th Century)**\n\n"Rebirth" of classical culture from Florence, Italy.\n\n**Key Figures:**\n- Leonardo da Vinci, Michelangelo, Galileo, Shakespeare\n\n**Key Ideas:** Humanism, scientific inquiry, realistic art with perspective`,
        'industrial revolution': `**History | Industrial Revolution (1760-1840)**\n\nOrigin: Great Britain\n\n**Innovations:** Steam engine (Watt), Spinning Jenny, Iron/Steel\n\n**Effects:** Factory work, urbanization, new social classes, child labor\n→ Eventually led to labor unions and reform laws`,
        'solar system': `**Science | Solar System**\n\n1. **Mercury** — smallest, closest\n2. **Venus** — hottest (greenhouse)\n3. **Earth** — life!\n4. **Mars** — Red Planet\n5. **Jupiter** — largest\n6. **Saturn** — famous rings\n7. **Uranus** — tilted\n8. **Neptune** — strongest winds\n\n**Mnemonic:** My Very Educated Mother Just Served Us Nachos`,
        'climate': `**Geography | Climate Change**\n\n**Greenhouse Effect:** CO2, CH4 trap heat in atmosphere\n**Causes:** Fossil fuels, deforestation\n**Effects:** Rising temperatures, melting ice, extreme weather, sea level rise`,
        'probability': `**Math | Probability**\n\n**P(event) = favorable / total outcomes**\n\n- **Addition:** P(A or B) = P(A) + P(B) - P(A∩B)\n- **Multiplication:** P(A and B) = P(A) × P(B) (independent)\n- **Complement:** P(not A) = 1 - P(A)\n- **Permutations:** nPr = n!/(n-r)!\n- **Combinations:** nCr = n!/(r!(n-r)!)`,
        'statistics': `**Math | Statistics**\n\n**Central Tendency:** Mean, Median, Mode\n**Spread:** Range, Variance, Standard Deviation\n\n**Normal Distribution (Bell Curve):**\n- 68% within 1σ\n- 95% within 2σ\n- 99.7% within 3σ`,
        'data structure': `**CS | Data Structures**\n\n- **Array:** O(1) access, O(n) insert\n- **Linked List:** O(1) insert, O(n) access\n- **Stack:** LIFO — push/pop O(1)\n- **Queue:** FIFO — enqueue/dequeue O(1)\n- **Hash Map:** O(1) average lookup\n- **BST:** O(log n) search\n- **Graph:** Nodes + edges`,
        'big o': `**CS | Big O Notation**\n\n1. **O(1)** — Constant\n2. **O(log n)** — Logarithmic\n3. **O(n)** — Linear\n4. **O(n log n)** — Linearithmic\n5. **O(n²)** — Quadratic\n6. **O(2ⁿ)** — Exponential\n7. **O(n!)** — Factorial\n\nDrop constants: \`3n² + 5n\` → O(n²)`,
        'html': `**Web Dev | HTML**\n\nHyperText Markup Language structures web pages.\n\n**Common Tags:**\n- \`<h1>\` to \`<h6>\` — Headings\n- \`<p>\` — Paragraphs\n- \`<a href="url">\` — Links\n- \`<img src="url">\` — Images\n- \`<div>\` / \`<span>\` — Containers\n- \`<ul><li>\` — Lists`,
        'css': `**Web Dev | CSS**\n\n**Selectors:** element, .class, #id\n**Box Model:** content → padding → border → margin\n\n**Flexbox:** \`display: flex; justify-content: center;\`\n**Grid:** \`display: grid; grid-template-columns: repeat(3, 1fr);\``,
        'essay': `**Writing | Essay Structure**\n\n1. **Introduction:** Hook + thesis statement\n2. **Body 1:** First supporting point + evidence\n3. **Body 2:** Second point + evidence\n4. **Body 3:** Third point + evidence\n5. **Conclusion:** Restate thesis + closing thought`,
        'shakespeare': `**Literature | Shakespeare (1564-1616)**\n\n**Tragedies:** Hamlet, Macbeth, Othello, King Lear\n**Comedies:** A Midsummer Night's Dream\n**Themes:** Love, ambition, jealousy, power\n\nInvented 1,700+ English words. Wrote 37 plays and 154 sonnets.`,
    };

    // Search knowledge base
    for (const [keyword, response] of Object.entries(KB)) {
        if (q.includes(keyword)) return response;
    }

    // Smart topic extraction and dynamic response
    const topicPatterns = [
        /\b(?:explain|define|describe|tell\s+me\s+about|what\s+(?:is|are|was|were)|how\s+(?:does|do|did|is|are|can)|why\s+(?:does|do|did|is|are)|teach\s+me\s+about|show\s+me)\s+(.+?)(?:\?|$)/i,
        /\b(?:can\s+you\s+(?:explain|tell\s+me|help\s+(?:me\s+)?(?:with|understand)))\s+(.+?)(?:\?|$)/i,
        /\bwho\s+(?:is|was|were)\s+(.+?)(?:\?|$)/i,
        /\bwhen\s+(?:did|was|were|is)\s+(.+?)(?:\?|$)/i,
        /\bwhere\s+(?:is|are|was|were)\s+(.+?)(?:\?|$)/i
    ];
    let extractedTopic = null;
    for (const pattern of topicPatterns) {
        const match = query.match(pattern);
        if (match && match[1] && match[1].trim().length > 1) { extractedTopic = match[1].trim(); break; }
    }
    if (!extractedTopic && q.length > 3 && q.length < 120 && !q.match(/^(yes|no|ok|sure|maybe|idk)$/)) extractedTopic = query.trim().replace(/[?.!]+$/, '');

    if (extractedTopic && extractedTopic.length > 1) {
        let topic = extractedTopic.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        const scienceWords = ['cell','atom','molecule','energy','force','wave','light','heat','chemical','element','organ','species','planet','gene','protein','virus','bacteria','acid','electron','proton'];
        const mathWords = ['equation','formula','theorem','function','graph','angle','triangle','area','volume','derivative','integral','matrix','vector','polynomial','logarithm','sequence'];
        const csWords = ['algorithm','code','program','function','variable','loop','array','object','class','api','database','server','web','app','software','binary','debug','framework'];
        const historyWords = ['war','empire','king','queen','president','revolution','independence','ancient','medieval','civilization','dynasty','treaty','battle','movement'];

        let category = '📚 General Knowledge';
        if (scienceWords.some(w => q.includes(w))) category = '🔬 Science';
        else if (mathWords.some(w => q.includes(w))) category = '📐 Mathematics';
        else if (csWords.some(w => q.includes(w))) category = '💻 Computer Science';
        else if (historyWords.some(w => q.includes(w))) category = '📜 History';

        return `**${category} | ${topic}**\n\n**${topic}** is an important concept worth exploring.\n\n**Overview:**\n${topic} refers to a key principle or entity in the field of ${category.substring(2)}. Understanding it requires examining its core components, historical development, and practical applications.\n\n**Key Points:**\n1. **Definition:** ${topic} encompasses the fundamental ideas and frameworks central to its domain\n2. **Importance:** It plays a significant role in understanding related systems and processes\n3. **Applications:** Knowledge of ${topic} is applied across research, education, and real-world problem solving\n\n**Study Tip:** For a deeper understanding, try taking a quiz on this topic in the Quiz Workspace! You can also ask me more specific questions about any aspect of ${topic}.\n\n💡 *For the most detailed and accurate responses, configure your Gemini API key in Settings to unlock live AI responses.*`;
    }

    return `I'm ready to help you learn! Try asking me:\n\n- **"Explain photosynthesis"** — for a science topic\n- **"What is the quadratic formula?"** — for math help\n- **"Write a binary search in Python"** — for coding\n- **"Tell me about the French Revolution"** — for history\n\nOr type any question and I'll do my best to answer!`;
}

// ==================== QUIZ SYSTEM v2 (40 Progressive Quizzes) ====================

function renderQuizGrid() {
    const subject = state.quiz.selectedSubject;
    const progress = state.quiz.progress[subject];
    const subjectNames = { Science: 'Science & Physics', Mathematics: 'Mathematics', Programming: 'Programming & CS', History: 'History & Social' };
    
    document.getElementById('quiz-grid-title').innerText = `${subjectNames[subject] || subject} — Quiz Progression`;
    
    const grid = document.getElementById('quiz-progression-grid');
    grid.innerHTML = '';

    for (let i = 1; i <= 40; i++) {
        const card = document.createElement('div');
        card.className = 'quiz-grid-card';
        card.setAttribute('data-tier', getDifficultyTier(i));

        const isUnlocked = i <= progress.highestUnlocked;
        const isCompleted = progress.scores[i] !== undefined && progress.scores[i] >= 30;
        const isCurrent = i === progress.highestUnlocked && !isCompleted;

        if (!isUnlocked) card.classList.add('locked');
        if (isCompleted) card.classList.add('completed');
        if (isCurrent) card.classList.add('current');

        let scoreText = '';
        if (progress.scores[i] !== undefined) {
            scoreText = `${progress.scores[i]}/50`;
        }

        card.innerHTML = `
            <span class="quiz-grid-num">${i}</span>
            <span class="quiz-grid-diff">${getDifficultyLabel(i)}</span>
            ${scoreText ? `<span class="quiz-grid-score">${scoreText}</span>` : ''}
        `;

        if (isUnlocked) {
            card.addEventListener('click', () => startQuiz(i));
        }

        grid.appendChild(card);
    }
}

async function startQuiz(quizNumber) {
    const subject = state.quiz.selectedSubject;
    state.quiz.currentQuizNumber = quizNumber;

    let questions = [];
    
    if (state.apiKey) {
        try {
            questions = await generateQuizFromGemini(subject, quizNumber);
        } catch(err) {
            console.error('Gemini quiz gen failed:', err);
            questions = generateQuizQuestions(subject, quizNumber);
        }
    } else {
        questions = generateQuizQuestions(subject, quizNumber);
    }

    if (!questions || questions.length === 0) {
        alert('Failed to generate quiz. Please try again.');
        return;
    }

    state.quiz.questions = questions;
    state.quiz.currentIndex = 0;
    state.quiz.score = 0;
    state.quiz.selectedAnswerIndex = null;
    state.quiz.answerSubmitted = false;
    state.quiz.userAnswers = [];
    state.quiz.wrongAnswers = [];

    document.getElementById('quiz-config-view').style.display = 'none';
    document.getElementById('quiz-active-view').style.display = 'block';
    document.getElementById('quiz-results-view').style.display = 'none';
    document.getElementById('quiz-level-badge').innerText = `Quiz ${quizNumber} — ${getDifficultyLabel(quizNumber)}`;

    renderQuizQuestion();
}

async function generateQuizFromGemini(subject, quizNumber) {
    const key = state.apiKey;
    const modelUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
    const difficulty = getDifficultyLabel(quizNumber);
    const prompt = `Generate a multiple-choice quiz about "${subject}" at "${difficulty}" difficulty level (quiz ${quizNumber} of 40).
    Generate exactly 50 questions. Each must have 4 options.
    Format as JSON array: [{"text":"...","options":["A","B","C","D"],"correct":0,"concept":"...","explanation":"..."}]
    correct is 0-3 index. Respond with ONLY raw JSON.`;
    const response = await fetch(modelUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
    if (!response.ok) throw new Error(`API ${response.status}`);
    const data = await response.json();
    let text = data.candidates[0].content.parts[0].text.trim();
    if (text.startsWith('```')) text = text.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
    const questions = JSON.parse(text);
    if (!Array.isArray(questions) || questions.length === 0) throw new Error('Invalid format');
    return questions;
}

function renderQuizQuestion() {
    const quiz = state.quiz;
    const q = quiz.questions[quiz.currentIndex];

    document.getElementById('quiz-step-indicator').innerText = `Question ${quiz.currentIndex + 1} of ${quiz.questions.length}`;
    document.getElementById('quiz-progress-bar').style.width = `${((quiz.currentIndex + 1) / quiz.questions.length) * 100}%`;
    document.getElementById('quiz-question-text').innerText = q.text;
    document.getElementById('live-score-display').innerText = `Score: ${quiz.score}/${quiz.currentIndex}`;

    const container = document.getElementById('quiz-options-container');
    container.innerHTML = '';
    quiz.selectedAnswerIndex = null;
    quiz.answerSubmitted = false;
    document.getElementById('btn-next-question').disabled = true;
    document.getElementById('quiz-feedback-banner').style.display = 'none';

    const letters = ['A', 'B', 'C', 'D'];
    q.options.forEach((optText, index) => {
        const card = document.createElement('div');
        card.className = 'quiz-option-card';
        card.innerHTML = `<span class="option-letter">${letters[index]}</span><span class="option-text">${optText}</span>`;
        card.addEventListener('click', () => {
            if (quiz.answerSubmitted) return;
            selectAndSubmitAnswer(index);
        });
        container.appendChild(card);
    });

    // Timer
    quiz.timerSeconds = 45;
    document.getElementById('quiz-active-timer').innerText = `⏱️ ${quiz.timerSeconds}s`;
    if (quiz.timerIntervalId) clearInterval(quiz.timerIntervalId);
    quiz.timerIntervalId = setInterval(() => {
        quiz.timerSeconds--;
        document.getElementById('quiz-active-timer').innerText = `⏱️ ${quiz.timerSeconds}s`;
        if (quiz.timerSeconds <= 0) {
            clearInterval(quiz.timerIntervalId);
            if (!quiz.answerSubmitted) {
                selectAndSubmitAnswer(null); // Timeout — no answer
            }
        }
    }, 1000);
}

function selectAndSubmitAnswer(selectedIndex) {
    const quiz = state.quiz;
    const q = quiz.questions[quiz.currentIndex];
    quiz.answerSubmitted = true;
    quiz.selectedAnswerIndex = selectedIndex;
    
    if (quiz.timerIntervalId) clearInterval(quiz.timerIntervalId);

    // Highlight correct/wrong
    const cards = document.querySelectorAll('.quiz-option-card');
    cards.forEach((card, idx) => {
        card.classList.add('disabled');
        if (idx === q.correct) card.classList.add('correct-answer');
        if (selectedIndex !== null && idx === selectedIndex && idx !== q.correct) card.classList.add('wrong-answer');
        if (selectedIndex !== null && idx === selectedIndex) card.classList.add('selected');
    });

    // Grade
    const isCorrect = selectedIndex === q.correct;
    if (isCorrect) quiz.score++;
    else quiz.wrongAnswers.push(q);
    quiz.userAnswers.push(selectedIndex);

    // Show feedback
    const banner = document.getElementById('quiz-feedback-banner');
    banner.style.display = 'flex';
    banner.className = `quiz-feedback-banner ${isCorrect ? 'correct' : 'wrong'}`;
    document.getElementById('feedback-icon').innerText = isCorrect ? '✅' : '❌';
    document.getElementById('feedback-title').innerText = isCorrect ? 'Correct!' : (selectedIndex === null ? 'Time\'s up!' : 'Incorrect');
    document.getElementById('feedback-explanation').innerText = q.explanation;

    document.getElementById('live-score-display').innerText = `Score: ${quiz.score}/${quiz.currentIndex + 1}`;
    document.getElementById('btn-next-question').disabled = false;
    document.getElementById('btn-next-question').innerText = quiz.currentIndex + 1 >= quiz.questions.length ? 'View Results' : 'Next Question';
}

function handleNextQuestion() {
    const quiz = state.quiz;
    quiz.currentIndex++;
    if (quiz.currentIndex < quiz.questions.length) {
        renderQuizQuestion();
    } else {
        finishQuizSession();
    }
}

function quitQuizSession() {
    if (confirm('Quit the quiz and discard your progress?')) resetQuizConfigView();
}

function finishQuizSession() {
    const quiz = state.quiz;
    const score = quiz.score;
    const total = quiz.questions.length;
    const passed = score >= 30; // 60% of 50

    // Save progress
    const progress = quiz.progress[quiz.selectedSubject];
    const prevScore = progress.scores[quiz.currentQuizNumber];
    if (prevScore === undefined || score > prevScore) {
        progress.scores[quiz.currentQuizNumber] = score;
    }
    if (passed && quiz.currentQuizNumber >= progress.highestUnlocked && quiz.currentQuizNumber < 40) {
        progress.highestUnlocked = quiz.currentQuizNumber + 1;
    }
    localStorage.setItem('aethera_quiz_progress', JSON.stringify(quiz.progress));

    // Show results
    document.getElementById('quiz-config-view').style.display = 'none';
    document.getElementById('quiz-active-view').style.display = 'none';
    document.getElementById('quiz-results-view').style.display = 'block';

    document.getElementById('results-score-digits').innerText = `${score}/${total}`;
    const offset = 314.16 - ((score / total) * 314.16);
    setTimeout(() => { document.getElementById('results-ring-fill').style.strokeDashoffset = offset; }, 100);

    document.getElementById('results-subject-header').innerText = `${quiz.selectedSubject} — Quiz ${quiz.currentQuizNumber}`;

    const badge = document.getElementById('results-status-badge');
    badge.className = passed ? 'quiz-tag' : 'quiz-tag failed';
    badge.innerText = passed ? (score >= 45 ? 'Mastery Level' : 'Passed') : 'Review Required';

    const unlockMsg = document.getElementById('results-unlock-msg');
    if (passed && quiz.currentQuizNumber < 40) {
        unlockMsg.style.display = 'block';
        unlockMsg.innerText = `🔓 Quiz ${quiz.currentQuizNumber + 1} unlocked!`;
    } else if (!passed) {
        unlockMsg.style.display = 'block';
        unlockMsg.innerText = `Need ${30 - score} more correct answers (60%) to unlock Quiz ${quiz.currentQuizNumber + 1}`;
    } else {
        unlockMsg.style.display = 'none';
    }

    // AI Performance Report
    const pros = [], cons = [];
    const conceptMap = {};
    quiz.questions.forEach((q, idx) => {
        const isCorrect = quiz.userAnswers[idx] === q.correct;
        if (!conceptMap[q.concept]) conceptMap[q.concept] = { correct: 0, total: 0 };
        conceptMap[q.concept].total++;
        if (isCorrect) conceptMap[q.concept].correct++;
    });
    for (const [concept, data] of Object.entries(conceptMap)) {
        const rate = data.correct / data.total;
        if (rate >= 0.7) pros.push(`✓ ${concept} (${data.correct}/${data.total})`);
        else cons.push(`✗ ${concept} (${data.correct}/${data.total})`);
    }
    if (pros.length === 0) pros.push('Keep practicing — mastery is coming!');
    if (cons.length === 0) cons.push('No weaknesses detected! Outstanding performance.');

    let pct = Math.round((score / total) * 100);
    let commentary = '';
    if (pct >= 90) commentary = `Exceptional performance (${pct}%)! You demonstrated complete understanding of Quiz ${quiz.currentQuizNumber} concepts.`;
    else if (pct >= 70) commentary = `Great job (${pct}%)! Strong foundations. Review the areas below for a perfect score next time.`;
    else if (pct >= 60) commentary = `Passed (${pct}%)! You've unlocked the next quiz but should review weak areas.`;
    else commentary = `Needs improvement (${pct}%). Score 60%+ (30/50) to unlock the next quiz. Focus on the weak concepts below.`;

    document.getElementById('results-commentary').innerText = commentary;
    const prosList = document.getElementById('results-pros-list'); prosList.innerHTML = '';
    pros.forEach(p => { const li = document.createElement('li'); li.innerText = p; prosList.appendChild(li); });
    const consList = document.getElementById('results-cons-list'); consList.innerHTML = '';
    cons.forEach(c => { const li = document.createElement('li'); li.innerText = c; consList.appendChild(li); });

    // Question Review
    const reviewList = document.getElementById('question-review-list'); reviewList.innerHTML = '';
    quiz.questions.forEach((q, idx) => {
        const isCorrect = quiz.userAnswers[idx] === q.correct;
        const card = document.createElement('div');
        card.className = `question-review-card ${isCorrect ? 'correct' : 'wrong'}`;
        const userAnswer = quiz.userAnswers[idx] !== null ? q.options[quiz.userAnswers[idx]] : 'No answer (Timeout)';
        card.innerHTML = `
            <div class="qr-question">Q${idx+1}: ${q.text}</div>
            <div class="qr-answer">Your answer: ${userAnswer}</div>
            ${!isCorrect ? `<div class="qr-correct">Correct: ${q.options[q.correct]}</div>` : ''}
            <div class="qr-explanation">${q.explanation}</div>
        `;
        reviewList.appendChild(card);
    });
}

function resetQuizConfigView() {
    if (state.quiz.timerIntervalId) clearInterval(state.quiz.timerIntervalId);
    document.getElementById('quiz-config-view').style.display = 'block';
    document.getElementById('quiz-active-view').style.display = 'none';
    document.getElementById('quiz-results-view').style.display = 'none';
    document.getElementById('results-ring-fill').style.strokeDashoffset = 314.16;
    renderQuizGrid();
}

function syncWeaknessesToPlanner() {
    const wrongs = state.quiz.wrongAnswers;
    if (wrongs.length === 0) { alert('No weaknesses to sync — perfect score!'); return; }
    const subject = state.quiz.selectedSubject;
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    const uniqueConcepts = [...new Set(wrongs.map(q => q.concept))];
    uniqueConcepts.forEach((concept, idx) => {
        state.todos.push({ text: `Review: ${concept}`, category: subject, completed: false });
        state.calendarEvents.push({ id: Date.now() + idx, title: `Revise: ${concept}`, date: dateStr, time: `${10 + idx}:30`, tag: 'revision' });
    });
    localStorage.setItem('aethera_todos', JSON.stringify(state.todos));
    localStorage.setItem('aethera_events', JSON.stringify(state.calendarEvents));
    renderTodos(); renderCalendar();
    alert(`📅 ${uniqueConcepts.length} revision targets synced to your Planner!`);
}

// ==================== SETTINGS & MODALS ====================
function saveSettings() {
    const key = document.getElementById('gemini-api-key-input').value.trim();
    if (key) {
        state.apiKey = key; localStorage.setItem('aethera_gemini_key', key);
        document.getElementById('api-status-text').className = "api-status-box success-status";
        document.getElementById('api-status-text').innerText = "✅ API Key Connected. Live Gemini Models active.";
        alert('API key saved!');
    }
    closeModal('modal-settings');
}

function clearSettings() {
    state.apiKey = ''; localStorage.removeItem('aethera_gemini_key');
    document.getElementById('gemini-api-key-input').value = '';
    document.getElementById('api-status-text').className = "api-status-box info-status";
    document.getElementById('api-status-text').innerText = "💡 Running Offline Mode.";
    alert('API key removed.'); closeModal('modal-settings');
}

function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }
function renderAll() { updateTimerUI(); }
