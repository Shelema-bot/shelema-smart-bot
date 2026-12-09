/**
 * Shelema Smart Bot - Localization Strings
 * Supported Languages:
 * 1. om: Afaan Oromo
 * 2. am: Amharic (አማርኛ)
 * 3. en: English
 */

const locales = {
  en: {
    welcome: '👋 Welcome to *Shelema Smart Bot*!\n\nYour AI-powered, multilingual assistant for Ethiopian education (Grade 9-10, Remedial, Freshman & University CS), community updates, support, and services.',
    chooseLanguage: '🌐 Please select your preferred language:',
    languageChanged: '✅ Language successfully set to *English*.',
    profileTitle: '👤 *User Profile*',
    name: 'Name',
    username: 'Username',
    telegramId: 'Telegram ID',
    language: 'Language',
    role: 'Role',
    notSet: 'Not set',
    helpTitle: '📖 *Available Commands*',
    helpCommands: [
      '/start - Welcome message and quick start',
      '/menu - Open the main interactive navigation menu',
      '/register - View or confirm your registration details',
      '/login - Get a secure Web Dashboard access link',
      '/forms - View available interactive forms & surveys',
      '/education - Open Ethiopian CS Education Center',
      '/universities - Browse Ethiopian universities',
      '/courses - Browse Computer Science courses',
      '/materials - Access lecture notes and documents',
      '/practice - Take practice exams & quizzes',
      '/projects - Explore worked CS projects & code',
      '/tutor <question> - Ask AI Tutor with grounded course context',
      '/myprogress - View your quiz scores & attempt history',
      '/language - Change your language preference',
      '/profile - View your profile details',
      '/social - View official social media profiles',
      '/help - Display this help guide',
    ].join('\n'),
    educationWelcome: '🎓 *Ethiopian Education Center (Grade 9-10, Remedial, Freshman & University CS)*\n\nAccess verified curricula, study notes, practice assessments, worked projects, and an AI tutor grounded in official materials.',
    selectUniversity: '🏛️ Please select your Ethiopian University:',
    selectCourse: '📚 Select a Computer Science Course:',
    universitySaved: '✅ Preferred university set to: *{name}*',
    courseSaved: '✅ Preferred course set to: *{title}* ({code})',
    noMaterialsFound: 'ℹ️ No verified learning documents uploaded yet for this course.',
    aiTutorUsage: '🤖 *AI Computer Science Tutor*\n\nUsage: `/tutor <your question here>`\nExample: `/tutor Explain how Dijkstra algorithm works in Data Structures`',
    unauthorized: '⛔ You do not have permission to perform this action.',
    serverError: '⚠️ An unexpected error occurred. Please try again later.',
  },
  om: {
    welcome: '👋 Baga nagaan gara *Shelema Smart Bot* dhuftan!\n\nGargaaraa keessan kan AI, barnoota (Kutaa 9-10, Remedial, Freshman fi Yuunivarsiitii), qunnamtii hawaasaa, fi tajaajiloota garaa garaaf qophaa\'e.',
    chooseLanguage: '🌐 Maaloo afaan filannoo keessanii filadhaa:',
    languageChanged: '✅ Afaan gara *Afaan Oromootti* jijjiirameera.',
    profileTitle: '👤 *Ibsa Eenyummaa Fayyadamaa*',
    name: 'Maqaa',
    username: 'Maqaa Fayyadamaa',
    telegramId: 'Eenyummaa Telegram',
    language: 'Afaan',
    role: 'Gahee',
    notSet: 'Hinto\'amne',
    helpTitle: '📖 *Ajajoota Jiran*',
    helpCommands: [
      '/start - Botiicha eegali fi afaan filadhu',
      '/menu - Baafata tajaajilaa mara bani',
      '/register - Galmee kee mirkaneessi',
      '/login - Liankii seensa daashboordii argadhu',
      '/forms - Gaaffilee fi unkaalee guutamu qaban',
      '/education - Giddugala Barnoota Saayinsii Kompiitaraa Bani',
      '/universities - Yuunivarsiitiiwwan Itoophiyaa ilaali',
      '/courses - Koorsiiwwan Saayinsii Kompiitaraa ilaali',
      '/materials - Qajeelcha fi nootiiwwan barnootaa argadhu',
      '/practice - Qormaata shaakalaa fi gaaffilee hojjadhu',
      '/projects - Piroojektiiwwan koodii wajjin qophaa\'an ilaali',
      '/tutor <gaaffii> - Gargaaraa AI gaafadhu',
      '/myprogress - Qormaata shaakalaa fi milkaa\'ina kee ilaali',
      '/language - Afaan filatte jijjiiri',
      '/profile - Odeeffannoo eenyummaa kee ilaali',
      '/social - Marsariitii fi miidiyaa hawaasaa ilaali',
      '/help - Gargaarsa fi ajajoota ilaali',
    ].join('\n'),
    educationWelcome: '🎓 *Giddugala Barnootaa Itoophiyaa (Kutaa 9-10, Remedial, Freshman fi Yuunivarsiitii)*\n\nSilabasii sirrii, nootiiwwan koorsii, qormaata shaakalaa, piroojektiiwwan, fi gargaaraa AI argadhaa.',
    selectUniversity: '🏛️ Maaloo Yuunivarsiitii keessan filadhaa:',
    selectCourse: '📚 Koorsii Saayinsii Kompiitaraa filadhaa:',
    universitySaved: '✅ Yuunivarsiitiin kee gara: *{name}* tti jijjiirameera.',
    courseSaved: '✅ Koorsiin kee gara: *{title}* ({code}) tti jijjiirameera.',
    noMaterialsFound: 'ℹ️ Sanadoonni mirkanaa\'an koorsii kanaaf ammatti hin argamne.',
    aiTutorUsage: '🤖 *Gargaaraa AI Barnoota Saayinsii Kompiitaraa*\n\nAkkaataa itti fayyadamaa: `/tutor <gaaffii kee asitti barreessi>`\nFakkeenya: `/tutor Algoorizimiin Dijkstra akkamitti hojjata?`',
    unauthorized: '⛔ Tarkaanfii kana raawwachuuf heeyyama hin qabdu.',
    serverError: '⚠️ Dogoggorri uumameera. Maaloo booda irra deebi\'aa yaalaa.',
  },
  am: {
    welcome: '👋 ወደ *Shelema Smart Bot* እንኳን ደህና መጡ!\n\nየኢትዮጵያ ትምህርት (9-10ኛ ክፍል፣ Remedial፣ Freshman እና ዩኒቨርሲቲ)፣ የድጋፍ መልዕክቶች እና ዘመናዊ አገልግሎቶችን የሚያገኙበት ባለብዙ ቋንቋ የቴሌግራም ቦት።',
    chooseLanguage: '🌐 እባክዎ የሚመርጡትን ቋንቋ ይምረጡ:',
    languageChanged: '✅ ቋንቋዎ በተሳካ ሁኔታ ወደ *አማርኛ* ተቀይሯል።',
    profileTitle: '👤 *የተጠቃሚ መገለጫ*',
    name: 'ስም',
    username: 'የተጠቃሚ ስም',
    telegramId: 'የቴሌግራም መለያ',
    language: 'ቋንቋ',
    role: 'ሚና',
    notSet: 'አልተመረጠም',
    helpTitle: '📖 *ዝርዝር ትዕዛዞች*',
    helpCommands: [
      '/start - ቦቱን እንደገና ለማስጀመር እና ቋንቋ ለመምረጥ',
      '/menu - ዋናውን የአገልግሎቶች ዝርዝር ማውጫ ለመክፈት',
      '/register - ምዝገባዎን ለማረጋገጥ እና መረጃዎን ለማየት',
      '/login - ወደ ድረ-ገጽ ዳሽቦርድ መግቢያ ሊንክ ለማግኘት',
      '/forms - ዝግጁ ቅጾችን እና መጠይቆችን ለመሙላት',
      '/education - የኮምፒውተር ሳይንስ የትምህርት ማዕከልን ለመክፈት',
      '/universities - የኢትዮጵያ ዩኒቨርሲቲዎችን ዝርዝር ለማየት',
      '/courses - የኮምፒውተር ሳይንስ ኮርሶችን ለመመልከት',
      '/materials - የትምህርት ማስታወሻዎችን እና ሰነዶችን ለማግኘት',
      '/practice - የፈተና ልምምዶችን ለመስራት',
      '/projects - ዝግጁ ፕሮጀክቶችን ከኮድ ጋር ለማየት',
      '/tutor <ጥያቄ> - የአይአይ አስተማሪውን ለመጠየቅ',
      '/myprogress - የፈተና ውጤቶችዎን እና ታሪክን ይመልከቱ',
      '/language - የመረጡትን ቋንቋ ለመቀየር',
      '/profile - የእርስዎን መገለጫ ለማየት',
      '/social - የማህበራዊ ሚዲያ ገጾቻችንን ለማየት',
      '/help - የእርዳታ መመሪያ ለማግኘት',
    ].join('\n'),
    educationWelcome: '🎓 *የኢትዮጵያ ትምህርት ማዕከል (9-10ኛ ክፍል፣ Remedial፣ Freshman እና ዩኒቨርሲቲ)*\n\nየተረጋገጡ የኮርስ ሰነዶች፣ ማስታወሻዎች፣ የፈተና ልምምዶች፣ ፕሮጀክቶች እና የአይአይ ረዳት አገልግሎት።',
    selectUniversity: '🏛️ እባክዎ ዩኒቨርሲቲዎን ይምረጡ:',
    selectCourse: '📚 እባክዎ የኮምፒውተር ሳይንስ ኮርስ ይምረጡ:',
    universitySaved: '✅ የመረጡት ዩኒቨርሲቲ ወደ *{name}* ተቀይሯል።',
    courseSaved: '✅ የመረጡት ኮርስ ወደ *{title}* ({code}) ተቀይሯል።',
    noMaterialsFound: 'ℹ️ ለዚህ ኮርስ የተረጋገጡ ሰነዶች አልተገኙም።',
    aiTutorUsage: '🤖 *የኮምፒውተር ሳይንስ አይአይ አስተማሪ*\n\nአጠቃቀም: `/tutor <የሚፈልጉትን ጥያቄ ያስገቡ>`\nለምሳሌ: `/tutor Dijkstra algorithm እንዴት ይሰራል?`',
    unauthorized: '⛔ ይህንን እርምጃ ለመፈፀም ፈቃድ የለዎትም።',
    serverError: '⚠️ ያልተጠበቀ ስህተት አጋጥሟል። እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ።',
  },
};

const getTranslation = (lang, key, params) => {
  const language = locales[lang] ? lang : 'en';
  let str = locales[language][key] || locales.en[key] || key;
  // Interpolate {placeholder} tokens from an optional params object, e.g.
  // getTranslation('om', 'universitySaved', { name: 'AAU' }) -> "...*AAU*..."
  if (params && typeof params === 'object') {
    str = str.replace(/\{(\w+)\}/g, (match, name) =>
      params[name] !== undefined ? String(params[name]) : match
    );
  }
  return str;
};

module.exports = {
  locales,
  getTranslation,
};
