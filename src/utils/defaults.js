export const DEFAULT_TIMETABLE_SLOTS = [
  {
    sort_order: 1,
    time_range: '5:00–5:30 AM',
    activity: 'Exercise',
    instructions: '15 minutes exercise + 15 minutes freshen up / light stretching',
    linked_section: 'habits',
  },
  {
    sort_order: 2,
    time_range: '5:30 AM onward',
    activity: 'Get ready for work',
    instructions: 'Breakfast and job preparation; keep a consistent sleep schedule',
    linked_section: 'timetable',
  },
  {
    sort_order: 3,
    time_range: '5:00–6:00 PM',
    activity: 'Video editing course',
    instructions: '1 hour learning + hands-on practice',
    linked_section: 'learning',
  },
  {
    sort_order: 4,
    time_range: '6:00–7:00 PM',
    activity: 'Content creation',
    instructions: 'Use the weekly content rotation on Page 3',
    linked_section: 'learning',
  },
  {
    sort_order: 5,
    time_range: '7:00–7:30 PM',
    activity: 'Break / dinner',
    instructions: 'Rest, food and family time',
    linked_section: 'water_money',
  },
  {
    sort_order: 6,
    time_range: '7:30–8:00 PM',
    activity: 'Book reading',
    instructions: '30 minutes; note one useful idea',
    linked_section: 'habits',
  },
  {
    sort_order: 7,
    time_range: '8:00–8:30 PM',
    activity: 'Meditation',
    instructions: '30 minutes in a quiet place',
    linked_section: 'habits',
  },
  {
    sort_order: 8,
    time_range: '8:30–8:45 PM',
    activity: 'Money tracking',
    instructions: 'Record income, expenses and savings',
    linked_section: 'water_money',
  },
  {
    sort_order: 9,
    time_range: '8:45–9:15 PM',
    activity: 'Flexible / unfinished work',
    instructions: 'Finish a post, plan tomorrow or take a break',
    linked_section: 'learning',
  },
  {
    sort_order: 10,
    time_range: '9:15–9:30 PM',
    activity: 'Manifestation',
    instructions: 'Write affirmations, visualise goals and choose one action for tomorrow',
    linked_section: 'affirmations',
  },
  {
    sort_order: 11,
    time_range: '9:30–10:00 PM',
    activity: 'Wind down / sleep preparation',
    instructions: 'Keep phone away and prepare for sleep; aim to sleep by 10 PM',
    linked_section: 'habits',
  },
];

export const ACTION_PLAN_PHASES = [
  {
    id: 'week1',
    titleHi: 'पहला सप्ताह (दिन १–७): दिनचर्या बनाएं',
    titleEn: 'Week 1 (Days 1–7): Build the Routine',
    items: [
      {
        key: 'w1_1',
        hi: 'रोज सुबह ५:०० बजे उठें और ५:०० से ५:३० बजे तक व्यायाम करें।',
        en: 'Wake up at 5:00 AM daily and exercise from 5:00 to 5:30 AM.',
      },
      {
        key: 'w1_2',
        hi: 'शाम ५ से ७ बजे तक वीडियो एडिटिंग सीखें और सामग्री तैयार करें।',
        en: 'Learn video editing and create content from 5:00 to 7:00 PM.',
      },
      {
        key: 'w1_3',
        hi: 'पढ़ने, ध्यान, धन-प्रबंधन और लक्ष्य-लेखन के लिए तय समय रखें।',
        en: 'Keep fixed slots for reading, meditation, money management, and goal writing.',
      },
      {
        key: 'w1_4',
        hi: 'पहले सप्ताह के सभी काम पूरे करने के बजाय नियमित शुरुआत पर ध्यान दें।',
        en: 'Focus on starting consistently rather than completing every task perfectly in Week 1.',
      },
    ],
  },
  {
    id: 'week2',
    titleHi: 'दूसरा सप्ताह (दिन ८–१४): निरंतरता बढ़ाएं',
    titleEn: 'Week 2 (Days 8–14): Increase Consistency',
    items: [
      {
        key: 'w2_1',
        hi: 'रोज की आदतों का रिकॉर्ड रखें और छूटे हुए काम अगले दिन फिर शुरू करें।',
        en: 'Log daily habits and restart missed tasks the very next day.',
      },
      {
        key: 'w2_2',
        hi: 'वीडियो एडिटिंग में सीखी गई तकनीक से कम-से-कम एक छोटा अभ्यास वीडियो बनाएं।',
        en: 'Create at least one short practice video using a technique learned in the editing course.',
      },
      {
        key: 'w2_3',
        hi: 'यूट्यूब और इंस्टाग्राम के लिए अगले विषय पहले से तय करें।',
        en: 'Plan upcoming topics for YouTube and Instagram in advance.',
      },
      {
        key: 'w2_4',
        hi: 'हर खर्च लिखें और सोशल मीडिया पर बिताया समय जांचें।',
        en: 'Write down every expense and review time spent on social media.',
      },
    ],
  },
  {
    id: 'week3',
    titleHi: 'तीसरा सप्ताह (दिन १५–२१): गुणवत्ता सुधारें',
    titleEn: 'Week 3 (Days 15–21): Improve Quality',
    items: [
      {
        key: 'w3_1',
        hi: 'वीडियो की शुरुआत, शीर्षक, थंबनेल और कैप्शन बेहतर बनाएं।',
        en: 'Improve video hooks/intros, titles, thumbnails, and captions.',
      },
      {
        key: 'w3_2',
        hi: 'एक ही एआई विषय से यूट्यूब वीडियो और इंस्टाग्राम रील तैयार करें।',
        en: 'Turn one AI topic into both a YouTube video and a shorter Instagram Reel.',
      },
      {
        key: 'w3_3',
        hi: 'दुकान और कपड़ों से जुड़े पोस्ट में स्पष्ट जानकारी और संपर्क का तरीका दें।',
        en: 'Include clear details and contact info in shop/job and clothes-related posts.',
      },
      {
        key: 'w3_4',
        hi: 'देखें कि किस सामग्री पर लोगों ने अधिक प्रतिक्रिया दी।',
        en: 'Track which content received stronger audience engagement.',
      },
    ],
  },
  {
    id: 'week4',
    titleHi: 'चौथा चरण (दिन २२–३१): समीक्षा और अगली योजना',
    titleEn: 'Phase 4 (Days 22–31): Review & Next Plan',
    items: [
      {
        key: 'w4_1',
        hi: 'बाकी सामग्री लक्ष्य पूरे करें और रोज के ट्रैकर में सही निशान लगाएं।',
        en: 'Complete remaining content targets and mark daily trackers accurately.',
      },
      {
        key: 'w4_2',
        hi: 'महीने की कमाई, खर्च, बचत और निवेश का कुल हिसाब करें।',
        en: 'Tally monthly income, expenses, savings, and investments.',
      },
      {
        key: 'w4_3',
        hi: 'अपनी सबसे अच्छी तीन आदतें और सुधार की जरूरत वाले तीन क्षेत्र लिखें।',
        en: 'Write your top 3 best habits and 3 areas needing improvement.',
      },
      {
        key: 'w4_4',
        hi: 'अगले ३१ दिनों के लिए छोटे, मापने योग्य लक्ष्य तय करें।',
        en: 'Set small, measurable goals for the next 31 days.',
      },
    ],
  },
];

export const ACTION_PLAN_QUESTIONS = [
  {
    key: 'q1_habit',
    numHi: '१.',
    hi: 'मैंने कौन-सी अच्छी आदत नियमित बनाई?',
    en: 'Which good habit did I build consistently?',
  },
  {
    key: 'q2_learning',
    numHi: '२.',
    hi: 'मेरा सबसे उपयोगी काम या सीख क्या रही?',
    en: 'What was my most useful work or learning?',
  },
  {
    key: 'q3_improve',
    numHi: '३.',
    hi: 'अगले महीने मैं किस एक चीज़ में सुधार करूंगा?',
    en: 'What is one thing I will improve next month?',
  },
];
