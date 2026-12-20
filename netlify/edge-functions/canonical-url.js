// One public address per page:
// - no .html and no /index: /engineering/cet-landing, never /engineering/cet-landing.html
// - every engineering page lives under /engineering. The old root addresses (/cet-landing,
//   /colleges/..., /exams/...) are indexed and linked, so they answer with a permanent redirect.
// Runs on the raw request path (netlify.toml redirects are matched after Netlify
// normalises paths, which can loop), so a target never matches this function again.

const RENAMED = {
  cutoff_checker: 'college_explorer',
  college_explorer_2026: 'college_explorer',
  mht_cet_college_predictor_2026: 'mht_cet_college_predictor',
  percentile_vs_college_predictor_2026: 'percentile_vs_college_predictor',
  'engineering-psychometric-test': 'branch',
};

// Single pages that moved from /<name> to /engineering/<name>
const MOVED_PAGES = [
  'ai-counsellor', 'air', 'auto-preference-builder', 'branch', 'calendar', 'career_library', 'cet-landing', 'cet_chatbot',
  'cet_colleges', 'cet_marks', 'cet_rank', 'college_explorer', 'comedk-landing', 'comedk-preference-builder', 'comedk_cutoff',
  'comedk_predictor', 'compare_colleges', 'csab', 'csab-landing', 'document_checklist', 'dse-landing', 'dse-preference-builder',
  'dse_college_predictor', 'dse_compare_colleges', 'dse_cutoff_checker', 'dse_results', 'josaa', 'josaa-landing',
  'josaa-preference-builder', 'josaa_cutoff', 'josaa_iit', 'josaa_marks', 'josaa_rank', 'manipal_cutoff',
  'mht_cet_college_predictor', 'non-cap-admissions', 'percentile_vs_college_predictor', 'preference-builder', 'results',
];
// Sections that moved with everything under them
const MOVED_SECTIONS = [
  'colleges', 'comedk-cutoff', 'compare', 'counselling-2027', 'dse-cutoff', 'exams', 'josaa-cutoff', 'mht-cet-colleges', 'mht-cet-cutoff',
];
const FUNCTION_SECTIONS = ['exams']; // their hub has no trailing slash; the static folders' hubs have one

const pages = new Set(MOVED_PAGES);
const sections = new Set(MOVED_SECTIONS);

// Returns the new path, or null when the path is already canonical.
export function canonicalPath(pathname) {
  let path = pathname;
  if (/\.html$/i.test(path)) path = path.slice(0, -5).toLowerCase();
  if (path === '/index' || path.endsWith('/index')) path = path.slice(0, -'index'.length);

  const inEngineering = path.startsWith('/engineering/');
  const rest = inEngineering ? path.slice('/engineering/'.length) : path.slice(1);
  const name = rest.replace(/\/+$/, '').toLowerCase();
  const page = RENAMED[name] || name;
  const section = rest.split('/')[0];

  if (path === '/engineering') path = '/engineering/';
  else if (pages.has(page)) path = '/engineering/' + page;
  else if (sections.has(section)) {
    const isFunction = FUNCTION_SECTIONS.includes(section);
    const tail = rest.slice(section.length).replace(/\/+$/, '');
    path = '/engineering/' + section + (tail || (isFunction ? '' : '/'));
  }
  return path === pathname ? null : path;
}

export default function handler(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return undefined;
  const url = new URL(request.url);
  const target = canonicalPath(url.pathname);
  if (!target) return undefined;
  return new Response(null, { status: 301, headers: { Location: target + url.search } });
}

export const config = {
  path: [
    '/*.html', '/*/*.html', '/*/*/*.html', '/index', '/*/index', '/*/*/index', '/engineering',
    ...[...MOVED_PAGES, ...Object.keys(RENAMED)].flatMap((p) => [`/${p}`, `/${p}/`, `/engineering/${p}/`]),
    ...Object.keys(RENAMED).map((p) => `/engineering/${p}`),
    ...MOVED_SECTIONS.flatMap((s) => [`/${s}`, `/${s}/*`]),
    '/engineering/exams/',
  ],
};
