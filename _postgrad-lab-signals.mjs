import { assertOfficialPostgradUrl, assertPostgradShape } from './_postgrad-contract.mjs';
import { isSubjectiveAdvisorDefamation } from './_postgrad-cleaner.mjs';

/**
 * Objective Research Group Academic Signal Synthesizer (CONST-PGR-03)
 * Uses OpenAlex CC0 public works/topics metadata + official faculty directory URLs.
 * Zero personal insults, zero unverified subjective rumors.
 */
export async function fetchOpenAlexLabSignal({
  universityNameEn,
  topicQuery,
  programId,
  officialFacultyUrl,
  groupOrDirection,
  matchedSkillIds = [],
  industryJointNote = null,
  fetchImpl = fetch,
  verifiedAt = new Date().toISOString().slice(0, 10),
  timeoutMs = 7000,
}) {
  assertOfficialPostgradUrl(officialFacultyUrl, 'PgLabSignal/officialFacultyUrl');
  if (isSubjectiveAdvisorDefamation(groupOrDirection)) {
    throw new Error('Blocked subjective/defamatory lab text');
  }
  let worksCount = 0;
  let topics = [];
  try {
    const q = encodeURIComponent(`${universityNameEn} ${topicQuery}`.trim());
    const url = `https://api.openalex.org/works?search=${q}&filter=from_publication_date:2024-01-01&per-page=5&mailto=course-compass-open@example.edu`;
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (res.ok) {
      const json = await res.json();
      worksCount = Number(json?.meta?.count) || 0;
      const seen = new Set();
      for (const work of json?.results || []) {
        for (const c of work?.topics || work?.concepts || []) {
          const name = String(c?.display_name || '').trim();
          if (name && !seen.has(name)) {
            seen.add(name);
            topics.push(name);
          }
          if (topics.length >= 4) break;
        }
        if (topics.length >= 4) break;
      }
    }
  } catch {
    // Graceful offline fallback handled below
  }

  const activityLevel = worksCount >= 40 ? 'high_active' : worksCount >= 12 ? 'steady' : 'low_recent';
  const record = {
    id: `pgl_oa_${programId.replace(/^pgp_/, '')}`,
    programId,
    groupOrDirection,
    recent3yWorksCnt: worksCount,
    activityLevel,
    researchTopics: topics.length ? topics : [topicQuery],
    matchedSkillIds,
    industryJointNote,
    officialFacultyUrl,
    verifiedAt,
  };
  assertPostgradShape('PgLabSignal', record);
  return record;
}
