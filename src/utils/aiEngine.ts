import type { Language, TaskPriority } from '../types';

export interface AssistantReply {
  content: string;
  followUps: string[];
  suggestedTasks: { title: string; priority: TaskPriority }[];
  noteTitle: string;
}

/* ------------------------------------------------------------------ */
/*  Tiny bilingual dictionary used by the Translate app (and polish)  */
/* ------------------------------------------------------------------ */
const PHRASES_EN_TO_BN: Record<string, string> = {
  hello: 'হ্যালো',
  hi: 'হাই',
  'good morning': 'সুপ্রভাত',
  'good afternoon': 'শুভ অপরাহ্ন',
  'good evening': 'শুভ সন্ধ্যা',
  'good night': 'শুভ রাত্রি',
  'how are you': 'আপনি কেমন আছেন?',
  'i am fine': 'আমি ভালো আছি',
  'thank you': 'ধন্যবাদ',
  thanks: 'ধন্যবাদ',
  please: 'অনুগ্রহ করে',
  yes: 'হ্যাঁ',
  no: 'না',
  welcome: 'স্বাগতম',
  love: 'ভালোবাসা',
  home: 'বাড়ি',
  family: 'পরিবার',
  school: 'স্কুল',
  work: 'কাজ',
  job: 'চাকরি',
  time: 'সময়',
  today: 'আজ',
  tomorrow: 'আগামীকাল',
  yesterday: 'গতকাল',
  water: 'পানি',
  food: 'খাবার',
  rice: 'ভাত',
  happy: 'খুশি',
  beautiful: 'সুন্দর',
  simple: 'সহজ',
  easy: 'সহজ',
  book: 'বই',
  friend: 'বন্ধু',
  teacher: 'শিক্ষক',
  student: 'ছাত্র',
  day: 'দিন',
  night: 'রাত',
  morning: 'সকাল',
  evening: 'সন্ধ্যা',
  week: 'সপ্তাহ',
  month: 'মাস',
  year: 'বছর',
  plan: 'পরিকল্পনা',
  task: 'কাজ',
  note: 'নোট',
  notes: 'নোটসমূহ',
  help: 'সাহায্য',
  learn: 'শিখুন',
  understand: 'বুঝুন',
  study: 'পড়াশোনা',
  exam: 'পরীক্ষা',
  'i love you': 'আমি তোমাকে ভালোবাসি',
  'see you later': 'পরে দেখা হবে',
  'take care': 'যত্ন নেবেন',
  'good luck': 'শুভকামনা',
  'what is your name': 'আপনার নাম কী?',
  'my name is': 'আমার নাম',
  'where are you': 'আপনি কোথায়?',
  'i am at home': 'আমি বাড়িতে আছি',
  'let us go': 'চলুন যাই',
  health: 'স্বাস্থ্য',
  money: 'টাকা',
  price: 'দাম',
  free: 'বিনামূল্যে',
  new: 'নতুন',
  old: 'পুরনো',
  big: 'বড়',
  small: 'ছোট',
  fast: 'দ্রুত',
  slow: 'ধীরে',
  good: 'ভালো',
  bad: 'খারাপ',
  important: 'গুরুত্বপূর্ণ',
  urgent: 'জরুরি',
};

const PHRASES_BN_TO_EN: Record<string, string> = Object.fromEntries(
  Object.entries(PHRASES_EN_TO_BN).map(([en, bn]) => [bn, en]),
);

function lookupWord(word: string, dict: Record<string, string>): string {
  const cleaned = word.trim();
  if (!cleaned) return word;
  const hit = dict[cleaned.toLowerCase()];
  return hit ?? cleaned;
}

/** Word/phrase-level EN <-> BN translation (offline, instant). */
export function translateSimple(text: string, dir: 'en-bn' | 'bn-en'): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const dict = dir === 'en-bn' ? PHRASES_EN_TO_BN : PHRASES_BN_TO_EN;
  const lower = trimmed.toLowerCase();
  if (dict[lower]) return dict[lower];

  // Longest phrases first so multi-word entries win over single words.
  const phrases = Object.keys(dict).sort((a, b) => b.length - a.length);
  let result = ' ' + (dir === 'en-bn' ? lower : trimmed) + ' ';
  for (const phrase of phrases) {
    if (phrase.includes(' ')) {
      result = result.split(' ' + phrase + ' ').join(' ' + dict[phrase] + ' ');
    }
  }
  return result
    .trim()
    .split(/\s+/)
    .map((w) => lookupWord(w, dict))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Light cleanup: tidy whitespace, capitalise sentences, final full stop. */
export function polishText(text: string): string {
  const lines = text
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);
  return lines
    .map((line) => {
      const fixed = line.charAt(0).toUpperCase() + line.slice(1);
      return /[.!?…।]$/.test(fixed) ? fixed : fixed + '.';
    })
    .join('\n');
}

/** First-two-sentences summary (or a trimmed preview). */
export function summarizeText(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (!flat) return '';
  const sentences = flat.match(/[^.!?…।]+[.!?…।]+/g);
  if (sentences && sentences.length >= 2) return sentences.slice(0, 2).join(' ').trim();
  return flat.length > 220 ? flat.slice(0, 220).trimEnd() + '…' : flat;
}

/* ------------------------------------------------------------------ */
/*  Rule-based assistant                                              */
/* ------------------------------------------------------------------ */
function deriveTitle(prompt: string): string {
  const cleaned = prompt
    .replace(/^(please\s+)?(help me\s+)?(summarize|summarise|polish|rewrite|translate|explain|make|create|plan|tell me about)\s+(this|my|a|the)?\s*/i, '')
    .replace(/[?!.]+$/, '')
    .trim();
  const words = (cleaned || prompt).split(/\s+/).filter(Boolean).slice(0, 6);
  const title = words.join(' ');
  return title ? title.charAt(0).toUpperCase() + title.slice(1) : 'Polash note';
}

function detectPriority(text: string): TaskPriority {
  const t = text.toLowerCase();
  if (/urgent|important|exam|today|immediately|জরুরি|গুরুত্বপূর্ণ|আজ/.test(t)) return 'focus';
  if (/quick|small|short|easy|quickly|দ্রুত|ছোট/.test(t)) return 'quick';
  return 'later';
}

export function generateAssistantReply(prompt: string, lang: Language): AssistantReply {
  const bn = lang === 'bn';
  const raw = prompt.trim();
  const lower = raw.toLowerCase();
  const noteTitle = deriveTitle(raw);

  const has = (...words: string[]) => words.some((w) => lower.includes(w));

  /* Greeting */
  if (/^(hi|hello|hey|হ্যালো|হাই|সালাম|আসসালামু|নমস্কার)\b/.test(lower) || has('hello polash')) {
    return {
      content: bn
        ? 'হ্যালো! আমি Polash। আজ আপনার জন্য কী করতে পারি — পরিকল্পনা বানানো, লেখা গুছানো, অনুবাদ, নাকি পড়াশোনায় সাহায্য?'
        : "Hello! I'm Polash. How can I make your day calmer — a plan, a polished note, a translation, or help studying?",
      followUps: bn
        ? ['আমার দিনের পরিকল্পনা বানাও', 'একটা ভদ্র মেসেজ লিখে দাও', 'সহজ করে বুঝিয়ে দাও']
        : ['Plan my day', 'Write a kind message', 'Explain something simply'],
      suggestedTasks: [],
      noteTitle: 'Polash says hello',
    };
  }

  /* Planning / tasks */
  if (has('plan my day', 'make a plan', 'study plan', 'schedule', 'পরিকল্পনা', 'পড়ার পরিকল্পনা', 'routine', 'to-do', 'tasks for')) {
    const isStudy = has('study', 'exam', 'পড়াশোনা', 'পরীক্ষা');
    return {
      content: bn
        ? `নিচে আপনার জন্য একটি সহজ পরিকল্পনা সাজিয়ে দিলাম${isStudy ? ' পড়াশোনার ওপর জোর দিয়ে' : ''}:\n\n1. দিনের সবচেয়ে গুরুত্বপূর্ণ কাজটি আগে শেষ করুন — মাত্র ২৫ মিনিটের ফোকাস সেশন।\n2. ছোট ছোট কাজগুলো একবারে সেরে ফেলুন, জমে উঠবে না।\n3. শেষে ৫ মিনিট নোট করে রাখুন কাল কী করবেন।\n\nচাইলে নিচের কাজগুলো আপনার Tasks লিস্টে যোগ করে দিতে পারি।`
        : `Here's a calm little plan for you${isStudy ? ', study-first' : ''}:\n\n1. Tackle the single most important thing first — just one 25-minute focus session.\n2. Clear the small tasks in one sweep so they don't pile up.\n3. Spend the last 5 minutes noting tomorrow's first step.\n\nWant me to add the tasks below to your Tasks list?`,
      followUps: bn
        ? ['এই পরিকল্পনাটা নোটে সেভ করো', 'আরও ছোট করে সাজাও']
        : ['Save this plan as a note', 'Make it even simpler'],
      suggestedTasks: isStudy
        ? [
            { title: bn ? 'সবচেয়ে কঠিন বিষয়টি ২৫ মিনিট পড়া' : 'Study the hardest topic for 25 minutes', priority: 'focus' },
            { title: bn ? 'গতকালের নোট রিভিশন দেওয়া' : 'Revise yesterday’s notes', priority: 'quick' },
            { title: bn ? 'কালকের জন্য পড়ার তালিকা তৈরি' : 'List tomorrow’s topics', priority: 'later' },
          ]
        : [
            { title: bn ? 'সবচেয়ে গুরুত্বপূর্ণ কাজটি আগে করা' : 'Do the most important task first', priority: 'focus' },
            { title: bn ? 'ছোট ছোট কাজগুলো সেরে ফেলা' : 'Clear the small errands', priority: 'quick' },
            { title: bn ? 'কালকের পরিকল্পনা লিখে রাখা' : 'Write tomorrow’s plan', priority: 'later' },
          ],
      noteTitle: bn ? 'আমার দিনের পরিকল্পনা' : 'My day plan',
    };
  }

  /* Message writing */
  if (has('message', 'letter', 'write to', 'teacher', 'মেসেজ', 'চিঠি', 'শিক্ষককে')) {
    return {
      content: bn
        ? `অবশ্যই — এখানে একটি ভদ্র মেসেজের খসড়া দিলাম, আপনি নিজের মতো করে বদলে নিতে পারবেন:\n\n“শ্রদ্ধেয় শিক্ষক, আসসালামু আলাইকুম। আশা করি ভালো আছেন। একটি ব্যক্তিগত কারণে আমার একটু বাড়তি সময় প্রয়োজন হলে আমি কৃতজ্ঞ থাকব। আপনার সুবিধামতো জানালে আমি সে অনুযায়ী কাজটি সম্পন্ন করব। ধন্যবাদ আপনাকে।”`
        : `Of course — here's a kind draft you can adapt:\n\n“Dear teacher, I hope you're doing well. Due to a personal reason, I would be grateful for a little extra time. I'll complete the work as soon as you suggest. Thank you for understanding.”`,
      followUps: bn ? ['এটাকে আরও ছোট করো', 'ইংরেজিতে অনুবাদ করো'] : ['Make it shorter', 'Translate it to বাংলা'],
      suggestedTasks: [{ title: bn ? 'মেসেজটি পাঠিয়ে দেওয়া' : 'Send the message', priority: detectPriority(raw) }],
      noteTitle: bn ? 'শিক্ষকের জন্য মেসেজ' : 'Message draft',
    };
  }

  /* Summarize */
  if (has('summarize', 'summarise', 'summary', 'সারসংক্ষেপ', 'সংক্ষেপ')) {
    const body = raw.replace(/^(please\s+)?(summarize|summarise|summary of|সারসংক্ষেপ করো|সংক্ষেপ করো)[:\s]*/i, '').trim();
    const summary = body ? summarizeText(body) : '';
    return {
      content: bn
        ? summary
          ? `সংক্ষেপে বললে:\n\n${summary}\n\nচাইলে এটি নোট হিসেবে সেভ করে রাখতে পারেন।`
          : 'আপনি যে লেখাটি সংক্ষেপ করতে চান, সেটি আমার কাছে পাঠান — আমি মূল কথাগুলো ছোট করে গুছিয়ে দেব।'
        : summary
          ? `In short:\n\n${summary}\n\nI can save this as a note for you whenever you're ready.`
          : "Send me the text you'd like summarized and I'll condense it to the key points.",
      followUps: bn ? ['এটাকে নোটে সেভ করো', 'আরও ছোট করো'] : ['Save this as a note', 'Make it shorter'],
      suggestedTasks: [],
      noteTitle,
    };
  }

  /* Polish / rewrite */
  if (has('polish', 'rewrite', 'fix my writing', 'গুছিয়ে লিখ', 'সাজিয়ে লিখ')) {
    const body = raw.replace(/^(please\s+)?(polish|rewrite|fix my writing)[:\s]*/i, '').trim();
    const polished = body ? polishText(body) : '';
    return {
      content: bn
        ? polished
          ? `গুছিয়ে লিখলে এমন হবে:\n\n${polished}`
          : 'আপনি যে লেখাটি গুছাতে চান, সেটি পাঠান — আমি বাক্যগুলো পরিষ্কার করে সাজিয়ে দেব।'
        : polished
          ? `Here's a polished version:\n\n${polished}`
          : "Send me the text you'd like polished and I'll tidy the wording for you.",
      followUps: bn ? ['এটাকে নোটে সেভ করো', 'সংক্ষেপ করো'] : ['Save this as a note', 'Summarize it'],
      suggestedTasks: [],
      noteTitle,
    };
  }

  /* Translation */
  if (has('translate', 'translation', 'অনুবাদ')) {
    const toBn = has('bangla', 'bengali', 'বাংলা', 'banglish');
    const body = raw.replace(/.*?(to bangla|to bengali|to banglish|to english|বাংলায়|ইংরেজিতে)[:\s]*/i, '').replace(/^(please\s+)?translate\s+/i, '').trim();
    const dir = toBn ? 'en-bn' : 'bn-en';
    const out = body ? translateSimple(body, dir) : '';
    return {
      content: bn
        ? out
          ? `অনুবাদ:\n\n${out}`
          : 'অনুবাদ করতে চাওয়া লেখাটি পাঠান — যেমন: "Translate good morning to Bangla"'
        : out
          ? `Translation:\n\n${out}`
          : 'Send the text you’d like translated — for example: “Translate thank you to Bangla”.',
      followUps: bn ? ['আরেকটা বাক্য অনুবাদ করো'] : ['Translate another sentence'],
      suggestedTasks: [],
      noteTitle: bn ? 'অনুবাদ' : 'Translation',
    };
  }

  /* Code help */
  if (has('code', 'function', 'bug', 'error', 'api', 'fetch', 'javascript', 'typescript', 'কোড', 'ফাংশন', 'এরর')) {
    return {
      content: bn
        ? 'কোড নিয়ে সাহায্য করতে পারি। সাধারণভাবে এভাবে এগোন সবচেয়ে নিরাপদ:\n\n1. সমস্যাটি ছোট একটি উদাহরণে নামিয়ে আনুন।\n2. ইনপুট ও প্রত্যাশিত আউটপুট লিখে রাখুন।\n3. ধাপে ধাপে যাচাই করুন কোন অংশটি ভুল উত্তর দিচ্ছে।\n\nআপনার কোড বা এরর মেসেজটি পাঠালে, ঠিক কোন লাইনটি সমস্যা করছে তা দেখিয়ে দেব। চাইলে Code স্টুডিওতে JSON ফরম্যাট বা টেক্সট পরিষ্কার করতেও পারেন।'
        : "Happy to help with code. A safe way to approach it:\n\n1. Shrink the problem into the smallest example that still fails.\n2. Write down the input and the expected output.\n3. Trace step-by-step to find which part returns the wrong thing.\n\nPaste your code or error message and I'll point to the exact line causing trouble. You can also format JSON or tidy messy text in the Code studio.",
      followUps: bn ? ['JSON ফরম্যাট করা শেখাও', 'একটা সহজ উদাহরণ দাও'] : ['Show me a small example', 'How do I format JSON?'],
      suggestedTasks: [{ title: bn ? 'সমস্যাটি ছোট উদাহরণে নামিয়ে আনা' : 'Shrink the bug to a small example', priority: 'later' }],
      noteTitle: bn ? 'কোড সাহায্য' : 'Code help',
    };
  }

  /* Thank you */
  if (has('thank', 'ধন্যবাদ', 'শুকরিয়া')) {
    return {
      content: bn ? 'স্বাগতম! এভাবে পাশে থাকতে পেরে খুশি হলাম। আর কিছু লাগলে বলুন।' : "You're very welcome! Glad I could help — just say the word if you need anything else.",
      followUps: bn ? ['আমার দিনের পরিকল্পনা বানাও'] : ['Plan my day'],
      suggestedTasks: [],
      noteTitle: bn ? 'ধন্যবাদ' : 'Thank you',
    };
  }

  /* Default helpful answer */
  const topic = raw.length > 90 ? raw.slice(0, 90).trimEnd() + '…' : raw;
  return {
    content: bn
      ? `“${topic}” — বিষয়টি নিয়ে এভাবে এগোতে পারেন:\n\n1. প্রথমে মূল লক্ষ্যটি এক বাক্যে লিখুন।\n2. কাজটি ২–৩টি ছোট ধাপে ভাগ করুন এবং সবচেয়ে গুরুত্বপূর্ণ ধাপটি আগে করুন।\n3. শেষ হলে ২ মিনিটে ফলাফলটি নোটে লিখে রাখুন — পরে অনেক কাজে লাগবে।\n\nআরেকটু বিস্তারিত চাইলে ঠিক কোন অংশটি কঠিন লাগছে তা বলুন, আমি আরও সহজ করে বুঝিয়ে দেব।`
      : `On “${topic}”, here's a simple way forward:\n\n1. Write the main goal in one sentence.\n2. Break it into 2–3 small steps and do the most important one first.\n3. When it's done, jot the result in a note — future you will be grateful.\n\nTell me which part feels hardest and I'll break that down even more simply.`,
    followUps: bn
      ? ['এটাকে কাজের তালিকা বানাও', 'নোটে সেভ করো', 'সহজ করে বোঝাও']
      : ['Turn this into tasks', 'Save this as a note', 'Explain it more simply'],
    suggestedTasks: has('today', 'আজ', 'now', 'urgent', 'জরুরি')
      ? [{ title: bn ? '“' + topic.slice(0, 40) + '” নিয়ে কাজ শুরু করা' : 'Start on: ' + topic.slice(0, 40), priority: detectPriority(raw) }]
      : [],
    noteTitle,
  };
}
