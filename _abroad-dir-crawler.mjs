import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { assertOfficialProgram } from './_abroad-contract.mjs';
import { createFirecrawlClient } from './_firecrawl-client.mjs';
import { isRobotsAllowed } from './_firecrawl-local-serve.mjs';

export const V3_DISCIPLINES = [
  'cs_ai',
  'data_ba',
  'ee_info',
  'mech_robo',
  'civil_arch_env',
  'mat_chem_bio',
  'med_ph_pharm',
  'econ_fin',
  'mgmt_mkt',
  'law_policy',
  'media_art_design',
  'edu_hum_soc',
];

export const V3_PREREQ_COURSE_TAGS = [
  'math_calculus',
  'math_linear_algebra',
  'math_prob_stat',
  'prog_basic',
  'cs_core',
  'ee_control_core',
  'econ_fin_core',
  'research_methods',
  'law_core',
  'med_bio_core',
  'arch_design_core',
  'chem_mat_core',
];

export const V3_MAJOR_FAMILIES = [
  'cs',
  'ee_auto',
  'mech_aero',
  'mat_chem',
  'env_energy',
  'civil_geo',
  'math_phys',
  'bio_agri',
  'med_pharm',
  'econ_fin',
  'mgmt_acct',
  'law_pub',
  'chinese_hist',
  'fl_trans',
  'media_art',
  'edu_psych',
];

const CRAWLER_BOT_AGENTS = ['firecrawl', 'firecrawllocal', 'coursecompass', 'coursecompassbot'];

const FX_TO_RMB = {
  HKD: 0.93,
  MOP: 0.90,
  SGD: 5.42,
  GBP: 9.25,
  EUR: 7.82,
  CHF: 8.28,
  SEK: 0.68,
  DKK: 1.05,
  USD: 7.24,
  CAD: 5.22,
  AUD: 4.76,
  NZD: 4.35,
  JPY: 0.048,
  KRW: 0.0053,
  CNY: 1,
  RMB: 1,
};

const LIVING_RMB_BY_REGION = {
  hk: 115000,
  sg: 120000,
  uk: 155000,
  eu: 115000,
  us_ca: 175000,
  au_nz: 140000,
  jp_kr: 90000,
};

const NOISE_URL_RE = /(?:^|\/|-|_)(?:undergraduate|bachelors?|ug-courses?|ba-hons|bsc-hons|beng-hons|llb-hons|foundation-year|high-school|pre-university|short-courses?|summer-school|winter-school|executive-education|cpd|microcredentials?|pgcert|pgdip|graduate-certificate|graduate-diploma|login|sign-?in|sign-?up|logout|register|auth|oauth|sso|cas|shibboleth|captcha|verify|turnstile|search|news|events|blog|press|alumni|staff|people|faculty-directory|donate|giving|vacancies|privacy|cookies|terms|legal|accessibility|sitemap|contact-us|accommodation|library|scholarships-only|fees-and-funding|how-to-apply)(?:\/|-|_|\.|\?|$)/i;

const STATIC_EXT_RE = /\.(?:pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|tar|gz|jpg|jpeg|png|gif|webp|svg|mp4|mp3|css|js|xml|json|ico|rss)$/i;

const PG_LINK_CUE_RE = /(?:postgraduate|graduate|masters?|msc|m-sc|ma-|meng|m-eng|mphil|mres|llm|mba|mph|march|m-arch|med|mpp|mpa|mdes|mfin|msba|phd|dphil|doctoral|tpg|pg\/|pgprog|programmes?|programs?|courses?|degrees?|studiengaenge)/i;

const HUB_INDEX_PATH_RE = /^\/(?:en\/)?(?:study|admissions?|education|prospective-students|academics|courses|programmes|programs|graduate|postgraduate|postgraduate-taught|masters|tpg|pg)(?:\/(?:taught|courses|programmes|programs|list|search|find-a-course|programme-list|available-programmes|index(?:\.html|\.php|\.aspx)?))?\/?$/i;

const ANTI_BOT_TEXT_RE = /^(?:just a moment|verify (?:that )?you are human|attention required|checking your browser|access denied|security check|captcha|cloudflare ray id)/i;

const DISCIPLINE_RULES = [
  {
    id: 'law_policy',
    re: /\b(?:ll\.?m|master of laws|juris|legal studies|international law|corporate law|intellectual property law|human rights law|public policy|public administration|mpp|mpa|global governance|international affairs|diplomacy)\b|法学|法律|国际法|公共政策|公共管理/i,
  },
  {
    id: 'med_ph_pharm',
    re: /\b(?:public health|mph|epidemiolog|biostatistics|clinical|medicine|medical|pharmac|nursing|global health|translational medicine|dentistry|immunolog|oncolog|neuroscience|health policy|biomedical sciences?)\b|公共卫生|临床医学|药学|流行病|护理/i,
  },
  {
    id: 'civil_arch_env',
    re: /\b(?:architectur|m\.?arch|urban planning|urban design|landscape|civil engineering|structural engineering|geotechnical|environmental|sustainability|sustainable|climate|water resources|renewable energy|clean energy|transportation engineering|construction|surveying|geomatics)\b|建筑|城乡规划|土木|环境|可持续|新能源/i,
  },
  {
    id: 'mat_chem_bio',
    re: /\b(?:materials? science|nanotechnolog|polymer|chemical engineering|chemistry|biotechnolog|bioengineering|molecular biolog|biochemistry|food science|agricultur|plant science|animal science|life sciences?)\b|材料|化学工程|化工|生物技术|食品科学|农学/i,
  },
  {
    id: 'mech_robo',
    re: /\b(?:robotic|mechatronic|mechanical engineering|aerospace|aeronautic|automotive|manufacturing|industrial engineering|autonomous systems|naval|marine engineering)\b|机器人|机械工程|航空航天|智能制造|车辆工程/i,
  },
  {
    id: 'ee_info',
    re: /\b(?:electrical|electronic|microelectronic|integrated circuits?|vlsi|semiconductor|telecommunication|wireless|signal processing|photonics|optics|power systems?|control and|control systems?|computer engineering|embedded systems?)\b|电气|电子|通信工程|集成电路|微电子|控制工程/i,
  },
  {
    id: 'data_ba',
    re: /\b(?:data science|business analytics|msba|analytics|statistics|statistical|operations research|operational research|quantitative methods|actuarial|decision sciences?|data engineering|information systems? management|bida|electronic commerce)\b|数据科学|商业分析|统计学|运筹|电子商务/i,
  },
  {
    id: 'econ_fin',
    re: /\b(?:finance|financial|mfin|mfe|economics|econometrics|accounting|banking|wealth management|investment|fintech|real estate finance|quantitative finance)\b|金融|经济学|会计|精算/i,
  },
  {
    id: 'mgmt_mkt',
    re: /\b(?:management|mba|marketing|supply chain|logistics|entrepreneurship|innovation|human resource|international business|strategy|organisational|organizational|project management|hospitality)\b|管理|市场营销|供应链|国际商务|创业/i,
  },
  {
    id: 'media_art_design',
    re: /\b(?:journalism|media|communication|design|interaction design|human[- ]computer interaction|hci|digital asset|film|curating|fine arts?|creative industries|visual|game design|advertising|public relations)\b|新闻|传播|新媒体|交互设计|艺术设计/i,
  },
  {
    id: 'edu_hum_soc',
    re: /\b(?:education|tesol|applied linguistics|teaching|pedagog|psycholog|sociolog|anthropolog|history|philosophy|literature|translation|interpreting|cultural studies|asian studies|social work|gender studies)\b|教育|语言学|心理学|社会学|翻译|人文/i,
  },
  {
    id: 'cs_ai',
    re: /\b(?:computer science|computing|artificial intelligence|machine learning|software engineering|cybersecurity|information security|natural language processing|computer vision|informatics|information technology)\b|计算机|人工智能|软件工程|网络安全|信息技术/i,
  },
];

const DISC_DEFAULTS = {
  cs_ai: {
    prereqTags: ['math_calculus', 'math_linear_algebra', 'prog_basic', 'cs_core'],
    majors: ['cs', 'ee_auto', 'math_phys', 'mat_mech'],
    crossMajors: ['ee_auto', 'mech_aero', 'math_phys', 'econ_fin', 'mgmt_acct', 'mat_chem', 'civil_geo', 'chinese_hist', 'mat_mech', 'econ', 'chinese', 'other'],
    modules: ['Machine Learning', 'Distributed Systems', 'Advanced Algorithms', 'Software Systems Engineering'],
  },
  data_ba: {
    prereqTags: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'prog_basic'],
    majors: ['cs', 'math_phys', 'econ_fin', 'mgmt_acct', 'ee_auto', 'econ', 'mat_mech'],
    crossMajors: ['cs', 'math_phys', 'econ_fin', 'mgmt_acct', 'ee_auto', 'mech_aero', 'econ', 'mat_mech', 'other'],
    modules: ['Statistical Inference', 'Machine Learning for Analytics', 'Optimization & Decision Modeling', 'Big Data Systems'],
  },
  ee_info: {
    prereqTags: ['math_calculus', 'math_linear_algebra', 'ee_control_core', 'prog_basic'],
    majors: ['ee_auto', 'cs', 'mech_aero', 'math_phys', 'mat_mech'],
    crossMajors: ['ee_auto', 'cs', 'mech_aero', 'math_phys', 'mat_mech'],
    modules: ['Digital Signal Processing', 'Integrated Circuits & VLSI', 'Embedded Control Systems', 'Wireless Communications'],
  },
  mech_robo: {
    prereqTags: ['math_calculus', 'math_linear_algebra', 'ee_control_core', 'prog_basic'],
    majors: ['mech_aero', 'ee_auto', 'cs', 'math_phys', 'mat_mech'],
    crossMajors: ['mech_aero', 'ee_auto', 'cs', 'mat_chem', 'civil_geo', 'mat_mech'],
    modules: ['Robot Kinematics & Dynamics', 'Autonomous Systems & Control', 'Finite Element Modeling', 'Mechatronic Design'],
  },
  civil_arch_env: {
    prereqTags: ['math_calculus', 'arch_design_core', 'research_methods'],
    majors: ['civil_geo', 'env_energy', 'mech_aero', 'mat_chem', 'mat_mech', 'other'],
    crossMajors: ['civil_geo', 'env_energy', 'media_art', 'mat_chem', 'econ_fin', 'mat_mech', 'other'],
    modules: ['Sustainable Urban Infrastructure', 'Architectural Studio & BIM', 'Environmental Impact Assessment', 'Renewable Energy Systems'],
  },
  mat_chem_bio: {
    prereqTags: ['math_calculus', 'chem_mat_core', 'med_bio_core'],
    majors: ['mat_chem', 'bio_agri', 'env_energy', 'med_pharm', 'mat_mech', 'other'],
    crossMajors: ['mat_chem', 'bio_agri', 'env_energy', 'med_pharm', 'mech_aero', 'mat_mech', 'other'],
    modules: ['Advanced Functional Materials', 'Reaction & Process Engineering', 'Molecular Biotechnology', 'Analytical Characterization'],
  },
  med_ph_pharm: {
    prereqTags: ['math_prob_stat', 'med_bio_core', 'research_methods'],
    majors: ['med_pharm', 'bio_agri', 'mat_chem', 'math_phys', 'edu_psych', 'other'],
    crossMajors: ['med_pharm', 'bio_agri', 'mat_chem', 'math_phys', 'mgmt_acct', 'law_pub', 'edu_psych', 'econ', 'other'],
    modules: ['Epidemiology', 'Biostatistical Methods', 'Health Systems & Policy', 'Clinical Trial Design'],
  },
  econ_fin: {
    prereqTags: ['math_calculus', 'math_prob_stat', 'econ_fin_core'],
    majors: ['econ_fin', 'mgmt_acct', 'math_phys', 'cs', 'econ', 'mat_mech'],
    crossMajors: ['econ_fin', 'mgmt_acct', 'math_phys', 'cs', 'ee_auto', 'econ', 'mat_mech'],
    modules: ['Corporate Finance', 'Financial Econometrics', 'Derivatives & Risk Management', 'Macroeconomic Analysis'],
  },
  mgmt_mkt: {
    prereqTags: ['math_prob_stat', 'econ_fin_core', 'research_methods'],
    majors: ['mgmt_acct', 'econ_fin', 'fl_trans', 'media_art', 'cs', 'econ', 'chinese', 'other'],
    crossMajors: ['mgmt_acct', 'econ_fin', 'cs', 'ee_auto', 'mech_aero', 'fl_trans', 'chinese_hist', 'media_art', 'econ', 'mat_mech', 'chinese', 'other'],
    modules: ['Strategic Management', 'Digital Marketing Analytics', 'Global Supply Chain Operations', 'Organizational Leadership'],
  },
  law_policy: {
    prereqTags: ['law_core', 'research_methods'],
    majors: ['law_pub', 'econ_fin', 'chinese_hist', 'fl_trans', 'econ', 'chinese', 'other'],
    crossMajors: ['law_pub', 'econ_fin', 'mgmt_acct', 'chinese_hist', 'fl_trans', 'env_energy', 'cs', 'econ', 'chinese', 'other'],
    modules: ['Comparative Constitutional & Public Law', 'International Economic Law', 'Public Policy Evaluation', 'Technology & IP Regulation'],
  },
  media_art_design: {
    prereqTags: ['arch_design_core', 'research_methods'],
    majors: ['media_art', 'chinese_hist', 'fl_trans', 'cs', 'edu_psych', 'chinese', 'econ', 'other'],
    crossMajors: ['media_art', 'chinese_hist', 'fl_trans', 'mgmt_acct', 'cs', 'edu_psych', 'chinese', 'econ', 'other'],
    modules: ['Digital Media Ecosystems', 'Interaction & UX Studio', 'Research Methods in Communication', 'Creative Capstone Project'],
  },
  edu_hum_soc: {
    prereqTags: ['research_methods'],
    majors: ['edu_psych', 'chinese_hist', 'fl_trans', 'law_pub', 'media_art', 'chinese', 'econ', 'other'],
    crossMajors: ['edu_psych', 'chinese_hist', 'fl_trans', 'law_pub', 'media_art', 'mgmt_acct', 'cs', 'chinese', 'econ', 'other'],
    modules: ['Second Language Acquisition & TESOL', 'Qualitative & Quantitative Social Inquiry', 'Educational Policy & Curriculum', 'Dissertation Seminar'],
  },
};

export function loadUniversitiesSeed100(seedUrl = new URL('./docs/sdd/study-abroad/universities-seed-100.json', import.meta.url)) {
  const parsed = JSON.parse(readFileSync(seedUrl, 'utf8'));
  return Array.isArray(parsed) ? parsed : parsed.universities || [];
}

export function classifyProgramDiscipline(text) {
  const hay = String(text || '').normalize('NFKC');
  for (const rule of DISCIPLINE_RULES) {
    if (rule.re.test(hay)) return rule.id;
  }
  return 'cs_ai';
}

export function inferPrereqTags(discipline, text = '', prereqMode = 'core_required') {
  const hay = String(text || '');
  const matched = new Set();
  if (/\b(?:calculus|real analysis|multivariable|differential equations)\b|微积分|高等数学/i.test(hay)) matched.add('math_calculus');
  if (/\b(?:linear algebra|matrix)\b|线性代数/i.test(hay)) matched.add('math_linear_algebra');
  if (/\b(?:probability|statistics|statistical|econometrics|biostatistics)\b|概率|统计/i.test(hay)) matched.add('math_prob_stat');
  if (/\b(?:programming|python|java|c\+\+|matlab|r language|coding)\b|编程|程序设计/i.test(hay)) matched.add('prog_basic');
  if (/\b(?:data structures|algorithms|operating systems|computer architecture|databases?)\b|数据结构|操作系统/i.test(hay)) matched.add('cs_core');
  if (/\b(?:circuits?|signals? and systems?|control theory|electromagnetics?|embedded|microelectronics?)\b|电路|控制/i.test(hay)) matched.add('ee_control_core');
  if (/\b(?:microeconomics|macroeconomics|corporate finance|accounting|investments?|financial)\b|经济学|金融|会计/i.test(hay)) matched.add('econ_fin_core');
  if (/\b(?:research methods?|dissertation|qualitative|quantitative research|academic writing|empirical)\b|研究方法/i.test(hay)) matched.add('research_methods');
  if (/\b(?:llb|law degree|jurisprudence|constitutional law|contract law|legal)\b|法学|法律/i.test(hay)) matched.add('law_core');
  if (/\b(?:biology|physiology|anatomy|pharmacology|clinical|epidemiology|public health|genetics|biomed)\b|生物|医学|药理/i.test(hay)) matched.add('med_bio_core');
  if (/\b(?:portfolio|architectural|studio|cad|bim|urban design|interaction design|visual design)\b|作品集|建筑设计/i.test(hay)) matched.add('arch_design_core');
  if (/\b(?:chemistry|thermodynamics|organic chemistry|materials science|chemical process|polymer)\b|化学|材料科学|热力学/i.test(hay)) matched.add('chem_mat_core');

  if (matched.size === 0) {
    const base = DISC_DEFAULTS[discipline]?.prereqTags || ['research_methods'];
    const fallback = prereqMode === 'cross_major_friendly' ? base.slice(0, 1) : base;
    fallback.forEach(t => matched.add(t));
  }
  return [...matched].filter(t => V3_PREREQ_COURSE_TAGS.includes(t));
}

export function inferAllowedMajors(discipline, prereqMode = 'core_required') {
  const def = DISC_DEFAULTS[discipline] || DISC_DEFAULTS.cs_ai;
  return [...new Set(prereqMode === 'cross_major_friendly' ? def.crossMajors : def.majors)];
}

export function estimateAnnualRmb(tuitionCurrency, tuitionAmount, durationMonths = 12, region = 'uk') {
  const fx = FX_TO_RMB[tuitionCurrency] ?? 7.2;
  const years = Math.max(1, durationMonths / 12);
  const annualTuitionRmb = (Number(tuitionAmount) * fx) / (durationMonths >= 18 && ['HKD', 'SGD', 'USD', 'CAD'].includes(tuitionCurrency) ? years : 1);
  const living = LIVING_RMB_BY_REGION[region] ?? 130000;
  return Math.round((annualTuitionRmb + living) / 1000) * 1000;
}

function isSameOfficialDomain(urlObj, officialDomain) {
  const domain = String(officialDomain || '').toLowerCase();
  const host = urlObj.hostname.toLowerCase();
  return host === domain || host.endsWith('.' + domain);
}

function normalizeCandidateLink(rawHref, baseHref, officialDomain) {
  const trimmed = String(rawHref || '').trim();
  if (!trimmed || /^(?:mailto:|tel:|javascript:|#)/i.test(trimmed)) return null;
  let parsed;
  try {
    parsed = new URL(trimmed, baseHref);
  } catch {
    return null;
  }
  if (parsed.protocol === 'http:' && isSameOfficialDomain(parsed, officialDomain)) {
    parsed.protocol = 'https:';
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return null;
  if (!isSameOfficialDomain(parsed, officialDomain)) return null;
  parsed.hash = '';
  for (const key of [...parsed.searchParams.keys()]) {
    if (/^(?:utm_|spm|fbclid|gclid|ref$|source$)/i.test(key)) parsed.searchParams.delete(key);
  }
  if (parsed.pathname.length > 1) parsed.pathname = parsed.pathname.replace(/\/+$/, '');
  return parsed;
}

export function discoverDirectoryLinks(markdownOrLinks, university, { baseUrl } = {}) {
  if (!university?.officialDomain) {
    throw new TypeError('discoverDirectoryLinks requires a university with officialDomain');
  }
  const baseHref = baseUrl || university.catalogueUrl || `https://${university.officialDomain}/`;
  const catalogueNormalized = normalizeCandidateLink(baseHref, baseHref, university.officialDomain)?.href || '';

  const candidates = [];
  const pushCandidate = (href, label = '') => {
    if (href) candidates.push({ href: String(href), label: String(label || '') });
  };

  if (typeof markdownOrLinks === 'string') {
    const text = markdownOrLinks;
    for (const m of text.matchAll(/\[([^\]]{1,200})\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      pushCandidate(m[2], m[1]);
    }
    for (const m of text.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      pushCandidate(m[1], m[2].replace(/<[^>]+>/g, ' '));
    }
    for (const m of text.matchAll(/https?:\/\/[^\s<>)"'\]]+/gi)) {
      pushCandidate(m[0], '');
    }
  } else if (Array.isArray(markdownOrLinks)) {
    for (const item of markdownOrLinks) {
      if (typeof item === 'string') pushCandidate(item, '');
      else if (item && typeof item === 'object') pushCandidate(item.url || item.href, item.title || item.text || item.label || '');
    }
  } else if (markdownOrLinks && typeof markdownOrLinks === 'object') {
    if (typeof markdownOrLinks.markdown === 'string') {
      for (const link of discoverDirectoryLinks(markdownOrLinks.markdown, university, { baseUrl: baseHref })) {
        pushCandidate(link, 'pg');
      }
    }
    if (Array.isArray(markdownOrLinks.links)) {
      for (const item of markdownOrLinks.links) {
        if (typeof item === 'string') pushCandidate(item, '');
        else if (item && typeof item === 'object') pushCandidate(item.url || item.href, item.title || item.text || '');
      }
    }
  }

  const seen = new Set();
  const discovered = [];

  for (const { href, label } of candidates) {
    const urlObj = normalizeCandidateLink(href, baseHref, university.officialDomain);
    if (!urlObj) continue;
    if (urlObj.href === catalogueNormalized || urlObj.pathname === '/' || !urlObj.pathname) continue;
    if (STATIC_EXT_RE.test(urlObj.pathname)) continue;
    if (NOISE_URL_RE.test(urlObj.pathname) || NOISE_URL_RE.test(urlObj.search)) continue;
    if (/[?&](?:q|query|s|search|keyword|sort|page|filter)=/i.test(urlObj.search)) continue;
    if (HUB_INDEX_PATH_RE.test(urlObj.pathname) && !urlObj.search) continue;

    const combined = `${urlObj.pathname} ${urlObj.search} ${label}`;
    if (!PG_LINK_CUE_RE.test(combined)) continue;

    const segments = urlObj.pathname.split('/').filter(Boolean);
    if (segments.length === 0) continue;

    if (!seen.has(urlObj.href)) {
      seen.add(urlObj.href);
      discovered.push(urlObj.href);
    }
  }

  return discovered;
}

function findVerbatimRequirementQuote(rawMarkdown, fallbackQuote) {
  const md = String(rawMarkdown || '');
  if (!md.trim()) throw new Error('Official markdown is empty');

  const rawLines = md.split(/\r?\n/);
  const reqPatterns = [
    /(?:applicants?\s+(?:seeking admission\s+)?(?:must|should|shall|normally|are required to|are expected to)\s+[^\r\n]{12,})/i,
    /(?:(?:a\s+)?minimum\s+(?:of\s+an?\s+|entry\s+requirement)[^\r\n]{12,})/i,
    /(?:an?\s+(?:upper\s+second[- ]class|first[- ]class|good\s+honours|recogni[sz]ed|four-year)\s+(?:uk\s+)?(?:honours\s+|bachelor)[^\r\n]{10,})/i,
    /(?:(?:bachelor['’]?s\s+degree|honours\s+degree|first[- ]cycle\s+degree|academic\s+bachelor)[^\r\n]{12,})/i,
    /(?:(?:you\s+)?have\s+completed\s+a\s+first[- ]?(?:or\s+second[- ]?)?cycle[^\r\n]{10,})/i,
    /(?:(?:candidates?|students?)\s+(?:must|should|shall)\s+(?:hold|have|possess|complete)[^\r\n]{12,})/i,
    /(?:(?:entry|admission|academic|prior)\s+(?:requirements?|coursework|qualification)[^\r\n]{14,})/i,
    /(?:hold\s+an?\s+(?:recogni[sz]ed\s+|good\s+)?bachelor[^\r\n]{12,})/i,
  ];

  for (const rawLine of rawLines) {
    const cleanSliceMatch = rawLine.match(/^(?:\s*(?:[-*+>]|\d+\.|#+)\s*)?([^\r\n]+?)\s*$/);
    if (!cleanSliceMatch) continue;
    const candidateLine = cleanSliceMatch[1];
    if (candidateLine.length < 18) continue;
    for (const re of reqPatterns) {
      const m = candidateLine.match(re);
      if (m) {
        let quote = (m[1] || m[0]).trim();
        if (quote.length > 220) {
          const cut = quote.lastIndexOf(' ', 220);
          quote = (cut > 40 ? quote.slice(0, cut) : quote.slice(0, 220)).trim();
        }
        if (quote.length >= 15 && md.includes(quote)) {
          return quote;
        }
      }
    }
  }

  if (typeof fallbackQuote === 'string' && fallbackQuote.trim().length >= 10 && md.includes(fallbackQuote.trim())) {
    return fallbackQuote.trim();
  }

  throw new Error('No explicit grounded requirementQuote found verbatim in official markdown');
}

function parseDurationMonths(markdown, fallbackMonths, region) {
  const md = String(markdown || '');
  const mDec = md.match(/\b(?:duration|full[- ]time|length|programme length|studyLoad)?[^\r\n]{0,40}?\b(\d(?:\.\d)?)\s*(?:calendar\s+|academic\s+)?years?\b/i);
  if (mDec) {
    const yrs = Number(mDec[1]);
    if (yrs >= 0.75 && yrs <= 6) return Math.min(72, Math.max(9, Math.round(yrs * 12)));
  }
  const mMon = md.match(/\b(\d{1,2})\s*months?\s*(?:\(full[- ]time\))?|\bfull[- ]time\s*[:：]?\s*(\d{1,2})\s*months?\b/i);
  if (mMon) {
    const months = Number(mMon[1] || mMon[2]);
    if (months >= 9 && months <= 72) return months;
  }
  if (Number.isInteger(fallbackMonths) && fallbackMonths >= 9 && fallbackMonths <= 72) return fallbackMonths;
  return ['eu', 'jp_kr'].includes(region) ? 24 : 12;
}

function parseTuition(markdown, university, fallbackSeed = {}) {
  const md = String(markdown || '');
  if (/\b(?:no\s+tuition\s+fees?|zero\s+tuition|tuition[- ]free)\b/i.test(md)) {
    const cur = university.countryCode === 'CH' ? 'CHF' : 'EUR';
    return { tuitionCurrency: cur, tuitionAmount: 0 };
  }
  const patterns = [
    { cur: 'HKD', re: /\b(?:HK\$|HKD)\s*([\d,]{4,9})\b/i },
    { cur: 'MOP', re: /\bMOP\s*([\d,]{4,9})\b/i },
    { cur: 'SGD', re: /\b(?:S\$|SGD)\s*([\d,]{4,9})\b/i },
    { cur: 'GBP', re: /(?:£|GBP\s*)([\d,]{4,8})\b/i },
    { cur: 'CHF', re: /\bCHF\s*([\d,']{3,8})\b/i },
    { cur: 'SEK', re: /\bSEK\s*([\d, ]{5,9})\b|\b([\d, ]{5,9})\s*SEK\b/i },
    { cur: 'DKK', re: /\bDKK\s*([\d, ]{5,9})\b|\b([\d, ]{5,9})\s*DKK\b/i },
    { cur: 'EUR', re: /(?:€\s*([\d,]{3,8})|\bEUR\s*([\d, ]{3,8})\b|\b([\d, ]{3,8})\s*EUR\b)/i },
    { cur: 'CAD', re: /\b(?:CA\$|CAD)\s*([\d,]{4,8})\b/i },
    { cur: 'AUD', re: /\b(?:A\$|AU\$|AUD)\s*([\d,]{4,8})\b/i },
    { cur: 'NZD', re: /\b(?:NZ\$|NZD)\s*([\d,]{4,8})\b/i },
    { cur: 'JPY', re: /\b(?:JPY|¥)\s*([\d,]{5,9})\b|\b([\d,]{5,9})\s*(?:yen|JPY)\b/i },
    { cur: 'KRW', re: /\bKRW\s*([\d,]{6,11})\b|\b([\d,]{6,11})\s*KRW\b/i },
    { cur: 'USD', re: /\b(?:US\$|USD)\s*([\d,]{4,8})\b/i },
  ];
  for (const { cur, re } of patterns) {
    const m = md.match(re);
    if (m) {
      const rawNum = (m[1] || m[2] || m[3] || '').replace(/[, ']/g, '');
      const amount = Number.parseInt(rawNum, 10);
      if (Number.isFinite(amount) && amount >= 0) return { tuitionCurrency: cur, tuitionAmount: amount };
    }
  }
  const dollar = md.match(/\$([\d,]{4,8})\b/);
  if (dollar) {
    const amount = Number.parseInt(dollar[1].replace(/,/g, ''), 10);
    const byCountry = { US: 'USD', CA: 'CAD', AU: 'AUD', NZ: 'NZD', SG: 'SGD', HK: 'HKD' };
    return { tuitionCurrency: byCountry[university.countryCode] || 'USD', tuitionAmount: amount };
  }
  const defaultCurByCountry = {
    HK: 'HKD', MO: 'MOP', SG: 'SGD', GB: 'GBP', CH: 'CHF', SE: 'SEK', DK: 'DKK',
    US: 'USD', CA: 'CAD', AU: 'AUD', NZ: 'NZD', JP: 'JPY', KR: 'KRW',
  };
  return {
    tuitionCurrency: fallbackSeed.tuitionCurrency || defaultCurByCountry[university.countryCode] || 'EUR',
    tuitionAmount: fallbackSeed.tuitionAmount ?? 25000,
  };
}

function parseLanguage(markdown, university, fallbackSeed = {}) {
  const md = String(markdown || '');
  const ieltsSub = md.match(/\bIELTS(?: Academic)?[^\r\n]{0,40}?(\d(?:\.\d)?)\s*(?:overall)?[^\r\n]{0,45}?(?:no\s+less\s+than|minimum(?:\s+of)?|at\s+least|and|with|sub-?score[s:]?\s*|each|every)[^\d\r\n]{0,20}(\d(?:\.\d)?)\b/i);
  const ieltsOnly = !ieltsSub && md.match(/\bIELTS(?: Academic)?\s*[:：]?\s*(\d(?:\.\d)?)\b/i);
  const toefl = md.match(/\bTOEFL(?:\s+iBT)?\s*[:：]?\s*(\d{2,3})\b/i);

  const ieltsOverall = ieltsSub ? Number(ieltsSub[1]) : ieltsOnly ? Number(ieltsOnly[1]) : (fallbackSeed.ieltsOverall ?? 6.5);
  const ieltsSubMin = ieltsSub ? Number(ieltsSub[2]) : (fallbackSeed.ieltsSubMin ?? 6.0);
  const toeflOverall = toefl ? Number.parseInt(toefl[1], 10) : (fallbackSeed.toeflOverall ?? 90);

  let langPolicy = fallbackSeed.langPolicy;
  if (/\bCET[- ]?6\b|大学英语六级/i.test(md)) langPolicy = 'cet6_accepted';
  else if (/\bconditional\s+offer\b|submit\s+english\s+scores?\s+after/i.test(md)) langPolicy = 'conditional_allowed';
  else if (!langPolicy) {
    langPolicy = ['uk', 'au_nz'].includes(university.region) ? 'conditional_allowed' : 'required_at_submit';
  }
  return { langPolicy, ieltsOverall, ieltsSubMin, toeflOverall };
}

function parseGreGmatPolicy(markdown, fallbackPolicy = 'not_required') {
  const md = String(markdown || '');
  if (/\b(?:GRE|GMAT)\s+(?:is\s+|are\s+)?(?:not\s+required|optional\s+and\s+not\s+required|waived)\b/i.test(md)) return 'not_required';
  if (/\b(?:must\s+submit|require[sd]?)\s+(?:a\s+)?(?:valid\s+)?(?:GRE|GMAT)\b|\b(?:GRE|GMAT)\s+(?:score\s+)?is\s+(?:mandatory|required)\b/i.test(md)) return 'required';
  if (/\b(?:GRE|GMAT)\s+(?:is\s+)?(?:optional|recommended|strongly\s+encouraged|encouraged)\b/i.test(md)) return 'optional_recommended';
  return fallbackPolicy;
}

function parseRounds(markdown, university, fallbackRounds = []) {
  const md = String(markdown || '');
  const rounds = [];
  const months = {
    jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
    apr: '04', april: '04', may: '05', jun: '06', june: '06', jul: '07', july: '07',
    aug: '08', august: '08', sep: '09', sept: '09', september: '09', oct: '10', october: '10',
    nov: '11', november: '11', dec: '12', december: '12',
  };

  for (const m of md.matchAll(/\b(Round\s*\d+|Stage\s*\d+|Priority\s+Deadline|Final\s+Deadline|Application\s+Deadline|Main\s+Deadline)\s*[:：-]?\s*(202[6-8]-\d{2}-\d{2})\b/gi)) {
    rounds.push({ round: m[1].trim(), deadline: m[2] });
  }
  for (const m of md.matchAll(/\b(\d{1,2})\s+([A-Za-z]{3,9})\s+(202[6-8])\s*(?:\((Round\s*\d+|Stage\s*\d+)\))?/g)) {
    const mm = months[m[2].toLowerCase()];
    if (!mm) continue;
    const deadline = `${m[3]}-${mm}-${String(m[1]).padStart(2, '0')}`;
    const label = m[4] ? m[4].trim() : `Deadline ${rounds.length + 1}`;
    if (!rounds.some(r => r.deadline === deadline)) {
      rounds.push({ round: label, deadline });
    }
  }
  if (rounds.length > 0) return rounds.slice(0, 4);
  if (Array.isArray(fallbackRounds) && fallbackRounds.length > 0) return fallbackRounds;
  return [
    { round: 'Main Window', openDate: '2026-10-01', deadline: university.region === 'au_nz' ? '2027-05-31' : '2027-02-15' },
  ];
}

function deriveSlugId(universityId, url, titleEn) {
  const shortUniv = universityId.replace(/^univ_/, '');
  const slug = (new URL(url).pathname.split('/').filter(Boolean).pop() || titleEn || 'program')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const hash = createHash('sha256').update(`${universityId}|${url}`).digest('hex').slice(0, 6);
  return `prog_${shortUniv}_${slug || 'pg'}_${hash}`;
}

export function extractProgramFromOfficialMarkdown(markdown, url, university, fallbackSeed = {}) {
  if (!university?.id || !university?.officialDomain) {
    throw new TypeError('extractProgramFromOfficialMarkdown requires a valid university');
  }
  assertOfficialProgram({ officialUrl: url }, university);
  const md = String(markdown || '');
  const firstHeading = (md.match(/^\s*#{1,3}\s+([^\r\n#]{4,140})/m)?.[1] || '').trim();
  if (ANTI_BOT_TEXT_RE.test(firstHeading)) {
    throw new Error('Anti-bot challenge detected; aborting without bypass');
  }

  const requirementQuote = findVerbatimRequirementQuote(md, fallbackSeed.requirementQuote);
  if (!md.includes(requirementQuote)) {
    throw new Error('Verification failed: markdown.includes(requirementQuote) must be true');
  }

  const titleEn = fallbackSeed.titleEn || firstHeading || 'Master of Science Programme';
  const titleZh = fallbackSeed.titleZh || `${university.nameZh}·${titleEn}`;
  const combinedText = `${titleEn}\n${titleZh}\n${md.slice(0, 4000)}`;

  const degreeType = fallbackSeed.degreeType || (
    /\b(?:ph\.?d|dphil|doctorate|doctoral)\b/i.test(titleEn) ? 'phd' :
    /\b(?:mphil|mres|master of philosophy|master by research)\b/i.test(titleEn) ? 'mphil_research' :
    'msc_taught'
  );

  const discipline = (fallbackSeed.discipline && V3_DISCIPLINES.includes(fallbackSeed.discipline))
    ? fallbackSeed.discipline
    : classifyProgramDiscipline(combinedText);

  const prereqMode = fallbackSeed.prereqMode || (
    /\bECTS\b/i.test(md) && university.region === 'eu' ? 'strict_ects' :
    /\b(?:any\s+discipline|non-computing|conversion|other\s+than\s+computer\s+science|all\s+undergraduate\s+majors)\b/i.test(md) ? 'cross_major_friendly' :
    'core_required'
  );

  const prereqCourseTags = Array.isArray(fallbackSeed.prereqCourseTags) && fallbackSeed.prereqCourseTags.length
    ? fallbackSeed.prereqCourseTags.filter(t => V3_PREREQ_COURSE_TAGS.includes(t))
    : inferPrereqTags(discipline, md, prereqMode);

  const allowedMajors = Array.isArray(fallbackSeed.allowedMajors) && fallbackSeed.allowedMajors.length
    ? [...new Set(fallbackSeed.allowedMajors)]
    : inferAllowedMajors(discipline, prereqMode);

  const durationMonths = parseDurationMonths(md, fallbackSeed.durationMonths, university.region);
  const { tuitionCurrency, tuitionAmount } = parseTuition(md, university, fallbackSeed);
  const estTotalRmbPerYear = fallbackSeed.estTotalRmbPerYear ?? estimateAnnualRmb(tuitionCurrency, tuitionAmount, durationMonths, university.region);
  const { langPolicy, ieltsOverall, ieltsSubMin, toeflOverall } = parseLanguage(md, university, fallbackSeed);
  const greGmatPolicy = parseGreGmatPolicy(md, fallbackSeed.greGmatPolicy || 'not_required');
  const rounds = parseRounds(md, university, fallbackSeed.rounds);
  const admissionMode = fallbackSeed.admissionMode || (
    /\brolling\s+basis\b/i.test(md) ? 'rolling' : rounds.length > 1 ? 'rounds' : 'fixed_deadline'
  );

  const blockedTiers = university.listStrictness === 'strict_list' && prereqMode !== 'cross_major_friendly'
    ? ['non_double_first_class']
    : [];
  const tierGpaRules = fallbackSeed.tierGpaRules || {
    qingbei: 80,
    '985': 82,
    '211': 84,
    double_first_class: 84,
    sino_foreign: 81,
    overseas: 80,
    ...(blockedTiers.includes('non_double_first_class') ? {} : { non_double_first_class: 87 }),
    blockedTiers,
  };

  const coreModules = Array.isArray(fallbackSeed.coreModules) && fallbackSeed.coreModules.length
    ? fallbackSeed.coreModules
    : (DISC_DEFAULTS[discipline]?.modules || DISC_DEFAULTS.cs_ai.modules);

  const orientation = fallbackSeed.orientation || (
    degreeType !== 'msc_taught' ? 'research' : ['eu', 'jp_kr'].includes(university.region) ? 'balanced' : 'career'
  );

  return {
    id: fallbackSeed.id || deriveSlugId(university.id, url, titleEn),
    schemaVersion: '1.0',
    universityId: university.id,
    titleEn,
    titleZh,
    degreeType,
    discipline,
    orientation,
    durationMonths,
    tuitionCurrency,
    tuitionAmount,
    estTotalRmbPerYear,
    tierGpaRules,
    prereqMode,
    prereqCourseTags,
    allowedMajors,
    langPolicy,
    ieltsOverall,
    ieltsSubMin,
    toeflOverall,
    greGmatPolicy,
    admissionMode,
    rounds,
    coreModules,
    officialUrl: url,
    requirementQuote,
    verifiedAt: fallbackSeed.verifiedAt || new Date().toISOString().slice(0, 10),
    livenessStatus: fallbackSeed.livenessStatus || 'active',
  };
}

async function fetchRobotsOnce(targetUrl, university, fetchImpl) {
  let current = new URL('/robots.txt', targetUrl);
  for (let hop = 0; hop <= 3; hop++) {
    assertOfficialProgram({ officialUrl: current.href }, university);
    const res = await fetchImpl(current.href, {
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: {
        'user-agent': 'CourseCompassBot/1.0 (+https://course-compass.local; robots-compliant)',
        accept: 'text/plain,*/*',
      },
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers?.get?.('location');
      if (!loc) throw new Error('robots.txt redirect missing Location header');
      current = new URL(loc, current);
      continue;
    }
    if (res.status === 404 || res.status === 410) return '';
    if ([401, 403, 429].includes(res.status)) {
      throw new Error(`Official robots.txt restricted (HTTP ${res.status}); zero-bypass stop`);
    }
    if (!res.ok) throw new Error(`Official robots.txt unavailable (HTTP ${res.status})`);
    return await res.text();
  }
  throw new Error('Official robots.txt exceeded safe redirect limit');
}

export async function checkUniversityRobots(rawUrl, university, fetchImpl = fetch, robotsCache = new Map()) {
  const url = new URL(rawUrl);
  assertOfficialProgram({ officialUrl: url.href }, university);
  let promise = robotsCache.get(url.origin);
  if (!promise) {
    promise = fetchRobotsOnce(url, university, fetchImpl);
    robotsCache.set(url.origin, promise);
    promise.catch(() => {
      if (robotsCache.get(url.origin) === promise) robotsCache.delete(url.origin);
    });
  }
  const robotsTxt = await promise;
  if (robotsTxt && !isRobotsAllowed(robotsTxt, url.pathname + url.search, CRAWLER_BOT_AGENTS)) {
    throw new Error(`Blocked by robots.txt: ${url.href}`);
  }
}

export async function crawlUniversityDirectory(university, {
  client = createFirecrawlClient({ embeddedFallback: true }),
  fetchImpl = fetch,
  limitPerSchool = 10,
  robotsCache = new Map(),
  now = new Date(),
  fallbackSeed = {},
} = {}) {
  if (!university?.catalogueUrl) {
    throw new Error(`University ${university?.id || 'unknown'} is missing catalogueUrl`);
  }
  assertOfficialProgram({ officialUrl: university.catalogueUrl }, university);
  await checkUniversityRobots(university.catalogueUrl, university, fetchImpl, robotsCache);

  const dirPage = await client.scrapePage({ url: university.catalogueUrl, maxAge: 86400000, timeoutMs: 12000 });
  const finalCatalogueUrl = dirPage.metadata?.url || dirPage.metadata?.sourceURL || university.catalogueUrl;
  assertOfficialProgram({ officialUrl: finalCatalogueUrl }, university);

  const discoveredLinks = discoverDirectoryLinks(dirPage, university, { baseUrl: finalCatalogueUrl });
  const targetLinks = discoveredLinks.slice(0, Math.max(0, limitPerSchool));

  const programs = [];
  const skipped = [];
  const verifiedAt = now.toISOString().slice(0, 10);

  for (const link of targetLinks) {
    try {
      await checkUniversityRobots(link, university, fetchImpl, robotsCache);
      const page = await client.scrapePage({ url: link, maxAge: 86400000, timeoutMs: 12000 });
      const resolvedUrl = page.metadata?.url || page.metadata?.sourceURL || link;
      assertOfficialProgram({ officialUrl: resolvedUrl }, university);
      const program = extractProgramFromOfficialMarkdown(page.markdown, resolvedUrl, university, {
        ...fallbackSeed,
        verifiedAt,
      });
      programs.push(program);
    } catch (err) {
      skipped.push({ url: link, reason: err?.message || 'ungrounded_or_blocked' });
    }
  }

  return {
    universityId: university.id,
    catalogueUrl: finalCatalogueUrl,
    discoveredLinks,
    programs,
    skipped,
  };
}
