import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  articles,
  courseModules,
  courses,
  eventsWorkshops,
  faqs,
  lessons,
  programs,
  siteSettings,
  teamMembers,
  testimonials,
} from './schema.ts';
import type { SiteConfig } from '../types/platform.ts';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  organizationName: 'MindSparQ Education & Technology',
  tagline: 'Structured Mental Math, AI Coding, Robotics & Educator Training in Butwal, Nepal',
  taglineNe: 'बुटवल, नेपालमा अब्याकस, वैदिक गणित, एआई कोडिङ, रोबोटिक्स तथा शिक्षक तालिम',
  address: 'Gyanbhoomi Path, Kalikanagar, Butwal-11',
  city: 'Butwal',
  province: 'Lumbini Province, Nepal',
  phone: '+977-98570-12345',
  whatsapp: '9779857012345',
  email: 'info@mindsparq.edu.np',
  openingHours: 'Sun–Fri, 7:00 AM – 7:00 PM',
  latitude: 27.6866,
  longitude: 83.4323,
  heroTitle: 'Practical STEM, Mental Math & Robotics for Nepal’s Next Generation',
  heroTitleNe: 'नेपालका विद्यार्थीहरूका लागि व्यावहारिक STEM, अब्याकस र रोबोटिक्स शिक्षा',
  heroSubtitle:
    'MindSparQ Education & Technology in Kalikanagar, Butwal delivers structured Abacus, Vedic Math, AI Coding, Robotics, Drone Training, and School STEM Labs for learners aged 5 to 18 and educators across Rupandehi.',
  heroSubtitleNe:
    'बुटवल-११, कालिकानगरस्थित माइन्डस्पार्कले ५ देखि १८ वर्षका विद्यार्थी, अभिभावक र विद्यालयहरूका लागि अब्याकस, वैदिक गणित, एआई कोडिङ, रोबोटिक्स, ड्रोन र शिक्षक तालिम सञ्चालन गर्दछ।',
  sections: {
    showPrograms: true,
    showCourses: true,
    showSchoolPartnerships: true,
    showEvents: true,
    showKnowledge: true,
    showTestimonials: true,
    showFaq: true,
  },
};

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const [{ total: programCount }] = await db.select({ total: count() }).from(programs);

  if (Number(programCount) === 0) {
    await db
      .insert(programs)
      .values([
        {
          slug: 'abacus-mental-math',
          title: 'Abacus & Mental Mathematics',
          titleNe: 'अब्याकस तथा मानसिक गणित',
          category: 'Mathematics',
          ageGroup: 'Ages 5–14',
          duration: '8 Levels · 3 Months/Level',
          summary:
            'Builds rapid mental calculation, photographic memory, concentration, and number confidence using structured Soroban progression.',
          summaryNe:
            'सोरोबान विधिमार्फत छिटो मानसिक गणना, एकाग्रता र गणितीय आत्मविश्वास विकास गर्ने कार्यक्रम।',
          description:
            'Designed for primary and lower-secondary students in Butwal and Rupandehi, our 8-level Abacus curriculum transitions learners from physical bead visualization to fast mental arithmetic without rote memorization.',
          outcomesJson: JSON.stringify([
            'Perform multi-digit addition, subtraction, multiplication, and division mentally',
            'Improve classroom concentration, listening recall, and exam speed',
            'Eliminate math anxiety through tangible visual models',
          ]),
          imageKey: 'abacus',
          seoTitle: 'Abacus Classes in Butwal | Mental Math Program – MindSparQ',
          metaDescription:
            'Enroll in structured Abacus and Mental Math classes in Kalikanagar, Butwal-11 for children ages 5–14. Small batches, certified trainers, and measurable progress.',
          focusKeyword: 'Abacus Classes in Butwal',
          status: 'published',
          sortOrder: 1,
        },
        {
          slug: 'vedic-mathematics',
          title: 'Vedic Mathematics',
          titleNe: 'वैदिक गणित',
          category: 'Mathematics',
          ageGroup: 'Ages 10–18',
          duration: '16 Weeks · 2 Sessions/Week',
          summary:
            'Master 16 classical sutras for faster algebraic simplification, mental squaring, roots, and competitive exam accuracy.',
          summaryNe:
            '१६ वैदिक सूत्रमार्फत विद्यालय र प्रतिस्पर्धात्मक परीक्षाका लागि छिटो र सटीक गणित समाधान।',
          description:
            'Ideal for Grades 5 to 12 preparing for SEE, Olympiad, and entrance examinations. Students learn logical cross-checking methods that cut calculation time dramatically.',
          outcomesJson: JSON.stringify([
            'Solve 3-digit multiplications, squares, and cube roots in seconds',
            'Apply algebraic shortcuts aligned with Nepal’s school curriculum',
            'Verify answers independently during timed school exams',
          ]),
          imageKey: 'abacus',
          seoTitle: 'Vedic Mathematics Classes Nepal | Fast Math Training – MindSparQ',
          metaDescription:
            'Learn Vedic Mathematics in Butwal and online across Nepal. Ideal for Grades 5–12 to build calculation speed, exam accuracy, and mathematical intuition.',
          focusKeyword: 'Vedic Mathematics Classes Nepal',
          status: 'published',
          sortOrder: 2,
        },
        {
          slug: 'ai-coding-for-kids',
          title: 'AI Coding for Kids',
          titleNe: 'बालबालिकाका लागि एआई कोडिङ',
          category: 'AI & Robotics',
          ageGroup: 'Ages 8–16',
          duration: '24 Weeks · Project-Based',
          summary:
            'Age-appropriate progression from Scratch logic and Python fundamentals to responsible AI literacy and interactive student apps.',
          summaryNe:
            'स्क्र्याच, पाइथन र सुरक्षित एआई परियोजनामार्फत तार्किक सोच र प्रोग्रामिङ सीप विकास।',
          description:
            'Students move beyond passive screen consumption to become creators—building games, logic workflows, Python utilities, and age-safe AI vision/language experiments.',
          outcomesJson: JSON.stringify([
            'Write structured Python programs and interactive logic projects',
            'Understand how machine learning models classify images and text',
            'Practice safe, ethical digital citizenship and algorithmic thinking',
          ]),
          imageKey: 'robotics',
          seoTitle: 'AI Coding for Kids in Nepal | Python & Logic Classes – MindSparQ',
          metaDescription:
            'Hands-on AI Coding classes for kids in Butwal and Nepal. Learn Scratch, Python, and practical AI literacy through weekly guided projects.',
          focusKeyword: 'AI Coding for Kids in Nepal',
          status: 'published',
          sortOrder: 3,
        },
        {
          slug: 'robotics-stem-education',
          title: 'Robotics & STEM Education',
          titleNe: 'रोबोटिक्स तथा STEM शिक्षा',
          category: 'AI & Robotics',
          ageGroup: 'Ages 9–17',
          duration: '20 Weeks · Lab Hardware Included',
          summary:
            'Hands-on electronics, sensors, Arduino/ESP32 microcontrollers, mechanical assembly, and autonomous rover engineering.',
          summaryNe:
            'इलेक्ट्रोनिक्स, सेन्सर, आर्डुइनो र रोबोट निर्माणमार्फत प्रयोगात्मक विज्ञान र इन्जिनियरिङ शिक्षा।',
          description:
            'Every student works directly with real circuits, ultrasonic sensors, motor drivers, and chassis assemblies at our Butwal STEM Lab or through our partner school lab installations.',
          outcomesJson: JSON.stringify([
            'Wire breadboard circuits safely with ultrasonic, IR, and servo modules',
            'Program autonomous line-following and obstacle-avoiding robots',
            'Present working hardware prototypes at school science exhibitions',
          ]),
          imageKey: 'robotics',
          seoTitle: 'Robotics Classes in Butwal | Hands-On STEM Lab – MindSparQ',
          metaDescription:
            'Join practical Robotics and STEM classes in Butwal, Rupandehi. Build real microcontroller robots with guided mentorship at MindSparQ.',
          focusKeyword: 'Robotics Classes in Butwal',
          status: 'published',
          sortOrder: 4,
        },
        {
          slug: 'drone-technology-training',
          title: 'Drone Technology Training',
          titleNe: 'ड्रोन प्रविधि तालिम',
          category: 'AI & Robotics',
          ageGroup: 'Ages 13–22',
          duration: '8 Weeks · Intensive Workshop',
          summary:
            'Aerodynamics fundamentals, flight controller assembly, simulator calibration, safety compliance, and aerial robotics mechanics.',
          summaryNe:
            'एरोडाइनामिक्स, फ्लाइट कन्ट्रोलर, सुरक्षित उडान अभ्यास र ड्रोन एसेम्बली तालिम।',
          description:
            'A structured technical pathway introducing secondary students and college learners to multirotor physics, brushless propulsion, telemetry safety, and Nepal aviation compliance awareness.',
          outcomesJson: JSON.stringify([
            'Assemble, balance, and configure educational quadcopter components',
            'Practice controlled flight maneuvers on simulators before field demos',
            'Understand battery safety, airspace rules, and agricultural/mapping use cases',
          ]),
          imageKey: 'robotics',
          seoTitle: 'Drone Technology Training in Nepal | Aerial Robotics – MindSparQ',
          metaDescription:
            'Learn quadcopter assembly, flight controller setup, and safe aerial robotics principles with MindSparQ Drone Technology Training in Butwal, Nepal.',
          focusKeyword: 'STEM Education in Nepal',
          status: 'published',
          sortOrder: 5,
        },
        {
          slug: 'dmit-learning-assessment',
          title: 'DMIT & Learning Assessment',
          titleNe: 'DMIT तथा सिकाइ मूल्याङ्कन',
          category: 'Skills & Assessment',
          ageGroup: 'Ages 4–Adult',
          duration: '1 Assessment + 1-on-1 Counseling',
          summary:
            'Structured learning-style counseling helping parents understand visual, auditory, and kinesthetic study preferences for academic planning.',
          summaryNe:
            'विद्यार्थीको सिकाइ शैली, रुचि र शैक्षिक मार्गदर्शनका लागि अभिभावक परामर्श सेवा।',
          description:
            'Paired with our academic counselors in Butwal, families receive an actionable study-habit roadmap covering subject focus, communication style, and co-curricular alignment.',
          outcomesJson: JSON.stringify([
            'Identify preferred learning modalities and study routines',
            'Receive a 45-minute bilingual parent counseling session',
            'Align extracurricular programs (Math, Robotics, Speaking) with strengths',
          ]),
          imageKey: 'campus',
          seoTitle: 'DMIT Test in Butwal | Learning Style Counseling – MindSparQ',
          metaDescription:
            'Book a DMIT & Learning Style Assessment in Butwal with dedicated parent counseling at MindSparQ Education & Technology.',
          focusKeyword: 'DMIT Test in Butwal',
          status: 'published',
          sortOrder: 6,
        },
        {
          slug: 'handwriting-development',
          title: 'Handwriting Development',
          titleNe: 'हस्तलेखन सुधार कार्यक्रम',
          category: 'Skills & Assessment',
          ageGroup: 'Ages 6–15',
          duration: '6 Weeks · English & Nepali',
          summary:
            'Ergonomic grip correction, uniform letter geometry, spacing discipline, and neat exam-speed writing in both English and Devanagari.',
          summaryNe:
            'अंग्रेजी र नेपाली दुवै भाषामा सफा, आकर्षक र छिटो हस्तलेखन विकास गर्ने ६ हप्ते तालिम।',
          description:
            'Clear handwriting boosts exam legibility and student confidence. Our guided drills correct posture, stroke rhythm, and line alignment with before-and-after portfolio tracking.',
          outcomesJson: JSON.stringify([
            'Correct pencil grip and wrist fatigue during long exams',
            'Achieve consistent letter sizing, slant, and word spacing',
            'Improve legibility across both English and Nepali notebooks',
          ]),
          imageKey: 'abacus',
          seoTitle: 'Handwriting Improvement Classes in Butwal | English & Nepali – MindSparQ',
          metaDescription:
            '6-week English and Nepali handwriting development program in Butwal for students ages 6–15.',
          focusKeyword: 'Handwriting Classes in Butwal',
          status: 'published',
          sortOrder: 7,
        },
        {
          slug: 'public-speaking-personality',
          title: 'Public Speaking & Personality Development',
          titleNe: 'वक्तृत्वकला तथा व्यक्तित्व विकास',
          category: 'Skills & Assessment',
          ageGroup: 'Ages 8–18',
          duration: '12 Weeks · Stage & Debate Labs',
          summary:
            'Structured stage presence, debate framing, vocal clarity, leadership etiquette, and confident bilingual presentation practice.',
          summaryNe:
            'मञ्चको डर हटाउने, प्रभावकारी भाषण, वादविवाद र नेतृत्व क्षमता विकास गर्ने तालिम।',
          description:
            'Through weekly impromptu speaking, group discussions, and recorded presentation feedback, shy learners build authentic poise for school assemblies and leadership roles.',
          outcomesJson: JSON.stringify([
            'Structure persuasive 3-minute speeches with clear openings and takeaways',
            'Overcome stage hesitation through supportive small-group practice',
            'Develop active listening, eye contact, and teamwork skills',
          ]),
          imageKey: 'workshop',
          seoTitle: 'Public Speaking & Personality Development in Butwal – MindSparQ',
          metaDescription:
            'Build stage confidence, debate skills, and leadership communication for students ages 8–18 in Butwal.',
          focusKeyword: 'Public Speaking Classes in Butwal',
          status: 'published',
          sortOrder: 8,
        },
        {
          slug: 'teacher-training-parenting',
          title: 'Teacher Training & Parenting Workshops',
          titleNe: 'शिक्षक तालिम तथा अभिभावक कार्यशाला',
          category: 'Educators & Schools',
          ageGroup: 'Teachers, Principals & Parents',
          duration: 'Custom 2-Day to 6-Week Modules',
          summary:
            'Practical classroom pedagogy, STEM & AI integration for school faculty, and mindful digital-age parenting seminars across Nepal.',
          summaryNe:
            'विद्यालयका शिक्षकहरूका लागि आधुनिक STEM शिक्षण विधि तथा अभिभावक अभिमुखीकरण कार्यशाला।',
          description:
            'Partner schools in Rupandehi and across Lumbini Province work with MindSparQ to upskill faculty in inquiry-based STEM labs, AI teaching assistants, and constructive student engagement.',
          outcomesJson: JSON.stringify([
            'Equip school teachers to run hands-on Robotics & Math clubs independently',
            'Provide ready-to-use lesson plans and rubric frameworks',
            'Guide parents on healthy screen habits and home study accountability',
          ]),
          imageKey: 'workshop',
          seoTitle: 'Teacher Training in Nepal | School STEM Workshops – MindSparQ',
          metaDescription:
            'Partner with MindSparQ for school teacher training, STEM lab setup, and parenting workshops in Butwal, Rupandehi, and across Nepal.',
          focusKeyword: 'Teacher Training in Nepal',
          status: 'published',
          sortOrder: 9,
        },
      ])
      .onConflictDoNothing();
  }

  const [{ total: courseCount }] = await db.select({ total: count() }).from(courses);
  if (Number(courseCount) === 0) {
    const insertedCourses = await db
      .insert(courses)
      .values([
        {
          slug: 'abacus-level-1-foundation',
          programSlug: 'abacus-mental-math',
          title: 'Abacus Level 1: Soroban Foundation',
          level: 'Beginner',
          accessType: 'free',
          durationWeeks: 12,
          priceNpr: 0,
          instructorName: 'Ramesh Prasad Pandey',
          summary: 'Open foundational curriculum introducing Soroban bead values, posture, and single-digit mental visualization.',
          status: 'published',
        },
        {
          slug: 'arduino-robotics-starter',
          programSlug: 'robotics-stem-education',
          title: 'Hands-On Arduino & Autonomous Rover Lab',
          level: 'Intermediate',
          accessType: 'paid',
          durationWeeks: 16,
          priceNpr: 8500,
          instructorName: 'Er. Suman Adhikari',
          summary: 'Complete hardware-to-code robotics curriculum with sensor integration, motor control, and ultrasonic obstacle avoidance.',
          status: 'published',
        },
        {
          slug: 'python-ai-for-young-builders',
          programSlug: 'ai-coding-for-kids',
          title: 'Python & Practical AI Builders Track',
          level: 'Beginner to Intermediate',
          accessType: 'paid',
          durationWeeks: 20,
          priceNpr: 9500,
          instructorName: 'Prativa Gyawali',
          summary: 'Guided weekly Python coding studio culminating in student-built logic apps and ethical AI literacy projects.',
          status: 'published',
        },
        {
          slug: 'school-educator-stem-certification',
          programSlug: 'teacher-training-parenting',
          title: 'Partner School STEM Educator Certification',
          level: 'Faculty Private',
          accessType: 'private',
          durationWeeks: 6,
          priceNpr: 12000,
          instructorName: 'Bishnu Maya Khanal',
          summary: 'Private faculty cohort covering lab facilitation, student rubric assessment, and interdisciplinary project design.',
          status: 'published',
        },
      ])
      .returning();

    const bySlug = new Map(insertedCourses.map((c) => [c.slug, c.id]));

    const abacusId = bySlug.get('abacus-level-1-foundation');
    if (abacusId) {
      const [mod1] = await db
        .insert(courseModules)
        .values({ courseId: abacusId, title: 'Module 1: Soroban Anatomy & Finger Technique', sortOrder: 1 })
        .returning();
      await db.insert(lessons).values([
        {
          moduleId: mod1.id,
          title: '1.1 Understanding Heaven and Earth Beads',
          content:
            'Each vertical rod on a Japanese Soroban holds one Heaven bead (value 5) above the reckoning bar and four Earth beads (value 1 each) below. Use the thumb to push Earth beads up and the index finger to move Earth beads down or toggle Heaven beads.',
          durationMinutes: 15,
          isPreview: true,
          sortOrder: 1,
          status: 'published',
        },
        {
          moduleId: mod1.id,
          title: '1.2 Direct Addition & Subtraction (0–9)',
          content:
            'Practice clearing the frame cleanly before every calculation. Run 3 sets of 10 direct-bead drills (e.g., 2 + 5 - 1 + 3 = 9) while maintaining upright posture and steady breathing.',
          durationMinutes: 25,
          isPreview: false,
          sortOrder: 2,
          status: 'published',
        },
      ]);
    }

    const roboticsId = bySlug.get('arduino-robotics-starter');
    if (roboticsId) {
      const [mod1] = await db
        .insert(courseModules)
        .values({ courseId: roboticsId, title: 'Module 1: Microcontroller Safety & Sensor Input', sortOrder: 1 })
        .returning();
      await db.insert(lessons).values([
        {
          moduleId: mod1.id,
          title: '1.1 Free Preview: Breadboards, Voltage & Pin Safety',
          content:
            'Welcome to the MindSparQ Robotics Lab! Before powering any Arduino Uno or ESP32 board, always inspect 5V and GND rail polarity and place a 220-ohm current-limiting resistor in series with LEDs.',
          durationMinutes: 20,
          isPreview: true,
          sortOrder: 1,
          status: 'published',
        },
        {
          moduleId: mod1.id,
          title: '1.2 Enrolled Only: Ultrasonic Distance Measurement & L298N Motor Logic',
          content:
            'Full lab wiring diagram, HC-SR04 echo timing formula (distance_cm = pulseDuration * 0.034 / 2), and PWM speed tuning code for two-wheel differential drive steering.',
          durationMinutes: 45,
          isPreview: false,
          sortOrder: 2,
          status: 'published',
        },
        {
          moduleId: mod1.id,
          title: '1.3 Enrolled Only: Autonomous Obstacle Avoidance State Machine',
          content:
            'Implement a clean non-blocking loop using millis(), trigger left/right ultrasonic sweeps when obstacles fall within 22cm, and log telemetry over Serial Monitor.',
          durationMinutes: 50,
          isPreview: false,
          sortOrder: 3,
          status: 'published',
        },
      ]);
    }

    const pythonId = bySlug.get('python-ai-for-young-builders');
    if (pythonId) {
      const [mod1] = await db
        .insert(courseModules)
        .values({ courseId: pythonId, title: 'Module 1: Thinking in Algorithms', sortOrder: 1 })
        .returning();
      await db.insert(lessons).values([
        {
          moduleId: mod1.id,
          title: '1.1 Free Preview: Variables, Loops & Interactive Quizzes',
          content:
            'Every program breaks down big problems into clear step-by-step instructions. In this preview session, you build a 12-line Nepali Geography Quiz using Python input() and conditionals.',
          durationMinutes: 25,
          isPreview: true,
          sortOrder: 1,
          status: 'published',
        },
        {
          moduleId: mod1.id,
          title: '1.2 Enrolled Only: Training Your First Image Classifier Safely',
          content:
            'Explore training vs. test datasets, bias inspection, and how confidence thresholds work when classifying recyclable materials in a classroom robotics project.',
          durationMinutes: 40,
          isPreview: false,
          sortOrder: 2,
          status: 'published',
        },
      ]);
    }

    const educatorId = bySlug.get('school-educator-stem-certification');
    if (educatorId) {
      const [mod1] = await db
        .insert(courseModules)
        .values({ courseId: educatorId, title: 'Module 1: Partner School Lab Operations', sortOrder: 1 })
        .returning();
      await db.insert(lessons).values([
        {
          moduleId: mod1.id,
          title: '1.1 Private Faculty Rubric & Weekly Lab Checklist',
          content:
            'Restricted partner-school facilitator guide covering 45-minute bell-schedule pacing, shared kit inventory sheets, and semester parent demo day templates.',
          durationMinutes: 35,
          isPreview: false,
          sortOrder: 1,
          status: 'published',
        },
      ]);
    }
  }

  const [{ total: articleCount }] = await db.select({ total: count() }).from(articles);
  if (Number(articleCount) === 0) {
    await db
      .insert(articles)
      .values([
        {
          slug: 'how-abacus-strengthens-concentration-primary-students',
          title: 'How Abacus Training Strengthens Focus and Math Confidence in Grades 1–7',
          titleNe: 'कक्षा १ देखि ७ का विद्यार्थीमा अब्याकसले कसरी एकाग्रता र गणित आत्मविश्वास बढाउँछ?',
          category: 'Parent Guides',
          excerpt:
            'A practical guide for parents in Butwal and Rupandehi on when to start Abacus, realistic weekly practice habits, and how mental visualization replaces finger counting.',
          content:
            'Many parents ask whether Abacus is still useful in an age of smartphones and calculators. The real benefit of Soroban training is not replacing calculators—it is training working memory, visual concentration, and calm numerical intuition during ages 5 to 14.\n\nAt MindSparQ in Kalikanagar, Butwal, students begin with tactile bead movement so numbers feel concrete rather than abstract. Within two levels, children transition to visualizing the bead frame mentally (Anzan), solving multi-step sums with noticeably faster classroom recall.\n\nKey Tips for Parents:\n1. Consistency beats marathon sessions—10 to 15 minutes of daily flash drills produces steadier gains than cramming once a week.\n2. Celebrate accuracy first; speed naturally follows accuracy.\n3. Pair Abacus in early grades with Vedic Mathematics once students enter Grade 6 and above.',
          authorName: 'Ramesh Prasad Pandey',
          authorUid: 'system',
          seoTitle: 'How Abacus Helps Primary Students in Nepal | MindSparQ Guide',
          metaDescription:
            'Discover how Abacus and mental math classes build concentration, working memory, and math confidence for children aged 5–14 in Butwal, Nepal.',
          focusKeyword: 'Abacus Classes in Butwal',
          status: 'published',
          publishedAt: new Date(),
        },
        {
          slug: 'stem-and-robotics-labs-for-schools-in-rupandehi',
          title: 'Setting Up a Practical Robotics & STEM Lab in Nepali Schools: A Principal’s Playbook',
          titleNe: 'नेपालका विद्यालयहरूमा व्यावहारिक रोबोटिक्स तथा STEM ल्याब स्थापना गर्ने मार्गदर्शन',
          category: 'School Partnerships',
          excerpt:
            'How school leaders across Rupandehi and Lumbini Province can launch sustainable weekly Robotics and AI labs without hardware sitting unused in cabinets.',
          content:
            'Buying robotics kits alone never transforms a school’s STEM culture. The schools in Rupandehi that see genuine student innovation focus on three pillars: structured grade-wise curriculum, trained in-house faculty, and term-end parent showcase days.\n\nMindSparQ’s School Partnership Model provides turnkey hardware kits, mapped 32-week lesson plans aligned with CDC science competencies, and co-teaching mentorship so existing computer and science teachers become confident STEM facilitators within a single academic session.',
          authorName: 'Er. Suman Adhikari',
          authorUid: 'system',
          seoTitle: 'School Robotics & STEM Lab Setup in Nepal | MindSparQ Partnerships',
          metaDescription:
            'A complete guide for school principals in Butwal and Nepal on launching sustainable Robotics, Coding, and STEM labs with teacher training.',
          focusKeyword: 'STEM Education in Nepal',
          status: 'published',
          publishedAt: new Date(),
        },
        {
          slug: 'ai-coding-for-kids-safe-roadmap-nepal',
          title: 'AI Literacy & Coding for Kids: What Parents Should Look for in a Curriculum',
          titleNe: 'बालबालिकाका लागि एआई र कोडिङ: अभिभावकले पाठ्यक्रममा के हेर्नुपर्छ?',
          category: 'STEM Education',
          excerpt:
            'Understanding the difference between passive prompt typing and real computational thinking, Python logic, and safe AI project building.',
          content:
            'As AI tools become ubiquitous in education, children need structured guidance to stay active thinkers rather than passive copy-pasters. A strong youth coding curriculum teaches decomposition, logic loops, debugging patience, and critical verification of AI outputs.\n\nIn our Butwal lab, younger learners (ages 8–10) master event-driven thinking with visual blocks before graduating to clean Python syntax, sensor data projects, and collaborative problem-solving.',
          authorName: 'Prativa Gyawali',
          authorUid: 'system',
          seoTitle: 'AI Coding for Kids in Nepal: Curriculum Guide – MindSparQ',
          metaDescription:
            'Learn what makes an effective AI and Python coding curriculum for kids aged 8–16 in Nepal.',
          focusKeyword: 'AI Coding for Kids in Nepal',
          status: 'published',
          publishedAt: new Date(),
        },
      ])
      .onConflictDoNothing();
  }

  const [{ total: eventCount }] = await db.select({ total: count() }).from(eventsWorkshops);
  if (Number(eventCount) === 0) {
    await db
      .insert(eventsWorkshops)
      .values([
        {
          slug: 'butwal-weekend-robotics-demo',
          title: 'Open STEM & Robotics Demonstration Day',
          eventDate: 'Every Saturday · 10:00 AM – 1:00 PM',
          location: 'MindSparQ Center, Gyanbhoomi Path, Kalikanagar, Butwal-11',
          audience: 'Parents & Students (Grades 2–10)',
          summary: 'Live autonomous rover demo, complimentary 20-minute Abacus orientation, and Q&A with our academic team.',
          status: 'published',
        },
        {
          slug: 'rupandehi-educators-ai-pedagogy-clinic',
          title: 'Rupandehi School Educators STEM & AI Pedagogy Clinic',
          eventDate: 'Monthly · Last Friday, 2:00 PM – 5:00 PM',
          location: 'MindSparQ Training Hall, Kalikanagar, Butwal-11',
          audience: 'School Principals, Math & ICT Teachers',
          summary: 'Hands-on session on integrating classroom robotics, math visualization, and responsible AI tools in Nepal’s school curriculum.',
          status: 'published',
        },
      ])
      .onConflictDoNothing();
  }

  const [{ total: teamCount }] = await db.select({ total: count() }).from(teamMembers);
  if (Number(teamCount) === 0) {
    await db.insert(teamMembers).values([
      {
        name: 'Ramesh Prasad Pandey',
        roleTitle: 'Founder & Academic Director',
        specialization: 'Abacus, Vedic Mathematics & Curriculum Architecture',
        credentials: 'M.Ed. Mathematics · Certified Soroban Master Trainer',
        bio: 'Leads MindSparQ’s institutional vision in Butwal, designing bilingual math and cognitive programs for students and partner schools across Lumbini Province.',
        sortOrder: 1,
      },
      {
        name: 'Er. Suman Adhikari',
        roleTitle: 'Head of Robotics & Drone Engineering',
        specialization: 'Embedded Systems, Arduino/ESP32 & Aerial Robotics',
        credentials: 'B.E. Electronics & Communication Engineering',
        bio: 'Mentors student hardware teams, oversees MindSparQ’s Butwal STEM Lab safety standards, and leads turnkey robotics lab deployments for partner schools.',
        sortOrder: 2,
      },
      {
        name: 'Prativa Gyawali',
        roleTitle: 'Lead AI & Coding Educator',
        specialization: 'Python, Computational Thinking & Youth AI Literacy',
        credentials: 'B.Sc. CSIT · Project-Based STEM Facilitator',
        bio: 'Designs age-calibrated coding pathways that guide primary and secondary students from visual logic to real Python applications.',
        sortOrder: 3,
      },
      {
        name: 'Bishnu Maya Khanal',
        roleTitle: 'Teacher Training & Student Counseling Lead',
        specialization: 'DMIT Counseling, Public Speaking & Faculty Development',
        credentials: 'M.A. Psychology · Child Learning Facilitator',
        bio: 'Conducts bilingual parent counseling sessions, handwriting clinics, and educator pedagogy workshops across Rupandehi.',
        sortOrder: 4,
      },
    ]);
  }

  const [{ total: testimonialCount }] = await db.select({ total: count() }).from(testimonials);
  if (Number(testimonialCount) === 0) {
    await db.insert(testimonials).values([
      {
        authorName: 'Kamala Bhandari',
        authorRole: 'Parent of Grade 5 Student',
        organization: 'Kalikanagar, Butwal-11',
        quote:
          'Before joining MindSparQ, my son hesitated on basic school multiplication drills. After two terms of Abacus, he finishes his math homework independently and genuinely enjoys mental sums.',
        programSlug: 'abacus-mental-math',
        isPublished: true,
      },
      {
        authorName: 'Dinesh Kumar Sharma',
        authorRole: 'Academic Coordinator',
        organization: 'Partner Secondary School, Rupandehi',
        quote:
          'What sets MindSparQ apart is their teacher mentorship. Instead of dropping off robotics kits and leaving, their trainers coached our science faculty until our students built working exhibition models.',
        programSlug: 'robotics-stem-education',
        isPublished: true,
      },
      {
        authorName: 'Sarita Paudel',
        authorRole: 'Parent of Grade 8 Student',
        organization: 'Tilottama, Rupandehi',
        quote:
          'The AI Coding and Public Speaking combination changed how my daughter approaches projects. She built a Python quiz app and confidently presented it in front of parents.',
        programSlug: 'ai-coding-for-kids',
        isPublished: true,
      },
    ]);
  }

  const [{ total: faqCount }] = await db.select({ total: count() }).from(faqs);
  if (Number(faqCount) === 0) {
    await db.insert(faqs).values([
      {
        question: 'Where is MindSparQ Education & Technology located?',
        questionNe: 'माइन्डस्पार्क एजुकेसन एण्ड टेक्नोलोजी कहाँ अवस्थित छ?',
        answer:
          'Our official learning center is located at Gyanbhoomi Path, Kalikanagar, Butwal-11, Rupandehi, Lumbini Province, Nepal. We also conduct school-based STEM labs and live online batches across Nepal.',
        answerNe:
          'हाम्रो आधिकारिक केन्द्र बुटवल-११, कालिकानगर, ज्ञानभूमि पथ, रूपन्देहीमा अवस्थित छ। हामी विद्यालयस्तरीय ल्याब र अनलाइन कक्षा पनि सञ्चालन गर्छौं।',
        category: 'Location & Schedule',
        sortOrder: 1,
      },
      {
        question: 'Which age groups can enroll in Abacus, Robotics, and AI Coding?',
        questionNe: 'अब्याकस, रोबोटिक्स र एआई कोडिङमा कुन उमेरका विद्यार्थी भर्ना हुन सक्छन्?',
        answer:
          'Abacus & Mental Math welcomes ages 5–14; AI Coding is tailored for ages 8–16; Robotics & STEM serves ages 9–17; Vedic Mathematics serves ages 10–18; and Drone Technology Training serves ages 13–22.',
        answerNe:
          'अब्याकस ५–१४ वर्ष, एआई कोडिङ ८–१६ वर्ष, रोबोटिक्स ९–१७ वर्ष, वैदिक गणित १०–१८ वर्ष र ड्रोन तालिम १३–२२ वर्षका विद्यार्थीका लागि उपयुक्त छ।',
        category: 'Admissions',
        sortOrder: 2,
      },
      {
        question: 'How does MindSparQ partner with schools in Rupandehi and Nepal?',
        questionNe: 'माइन्डस्पार्कले विद्यालयहरूसँग कसरी सहकार्य गर्छ?',
        answer:
          'We partner with schools for annual STEM & Robotics Labs, weekly Abacus/Vedic Math co-curricular periods, and certified Teacher Training workshops with structured syllabi and term evaluations.',
        answerNe:
          'हामी विद्यालयहरूमा वार्षिक STEM तथा रोबोटिक्स ल्याब, साप्ताहिक अब्याकस/वैदिक गणित कक्षा र शिक्षक तालिममार्फत सहकार्य गर्छौं।',
        category: 'School Partnerships',
        sortOrder: 3,
      },
      {
        question: 'Can my child attend a free trial or assessment before admission?',
        questionNe: 'भर्ना हुनुअघि निःशुल्क डेमो वा मूल्याङ्कन कक्षा लिन मिल्छ?',
        answer:
          'Yes. Parents can submit an Admission Inquiry directly on this website to schedule a complimentary 30-minute orientation and level placement session at our Kalikanagar center.',
        answerNe:
          'हो, अभिभावकहरूले यही वेबसाइटबाट Inquiry भरेर कालिकानगर केन्द्रमा निःशुल्क अभिमुखीकरण र स्तर मूल्याङ्कन कक्षा बुक गर्न सक्नुहुन्छ।',
        category: 'Admissions',
        sortOrder: 4,
      },
    ]);
  }

  const existingConfig = await db.select().from(siteSettings).limit(1);
  if (existingConfig.length === 0) {
    await db
      .insert(siteSettings)
      .values({
        key: 'site_config',
        valueJson: JSON.stringify(DEFAULT_SITE_CONFIG),
        updatedByEmail: 'system',
      })
      .onConflictDoNothing();
  }
}
