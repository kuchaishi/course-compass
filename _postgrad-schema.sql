CREATE TABLE IF NOT EXISTS pg_universities (
  id                    TEXT PRIMARY KEY NOT NULL,
  name_zh               TEXT NOT NULL,
  short_name            TEXT NOT NULL,
  province              TEXT NOT NULL,
  city                  TEXT NOT NULL,
  tier                  TEXT NOT NULL CHECK (tier IN ('c9', '985', '211', 'double_first_class', 'research_inst', 'provincial_key', 'regular_undergrad')),
  has_tuimian_qual      INTEGER NOT NULL CHECK (has_tuimian_qual IN (0, 1)),
  est_tuimian_rate_low  REAL,
  est_tuimian_rate_high REAL,
  has_guoyou_plan       INTEGER NOT NULL DEFAULT 0 CHECK (has_guoyou_plan IN (0, 1)),
  has_eng_special_plan  INTEGER NOT NULL DEFAULT 0 CHECK (has_eng_special_plan IN (0, 1)),
  national_line_zone    TEXT NOT NULL CHECK (national_line_zone IN ('zone_a', 'zone_b')),
  grading_style_hint    TEXT NOT NULL CHECK (grading_style_hint IN ('strict_dry', 'moderate', 'generous_wet')),
  official_gs_domain    TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS pg_programs (
  id                      TEXT PRIMARY KEY NOT NULL,
  schema_version          TEXT NOT NULL CHECK (schema_version = '1.0'),
  university_id           TEXT NOT NULL REFERENCES pg_universities(id),
  college_name            TEXT NOT NULL,
  major_code              TEXT NOT NULL,
  major_name              TEXT NOT NULL,
  degree_type             TEXT NOT NULL CHECK (degree_type IN ('academic_master', 'prof_master', 'direct_phd', 'guoyou_master', 'eng_special')),
  major_family            TEXT NOT NULL,
  cross_major_allowed     TEXT NOT NULL CHECK (cross_major_allowed IN ('any_major', 'same_discipline_group', 'strict_related_only', 'illegal_for_law_grad', 'clinical_five_year_only')),
  duration_years          REAL NOT NULL CHECK (duration_years BETWEEN 2.0 AND 6.0),
  tuition_rmb_per_year    INTEGER NOT NULL CHECK (tuition_rmb_per_year >= 0),
  dorm_policy             TEXT NOT NULL CHECK (dorm_policy IN ('guaranteed', 'campus_lottery', 'none_self_rent', 'subsidy_provided', 'unknown')),
  est_rent_rmb_per_year   INTEGER NOT NULL DEFAULT 0 CHECK (est_rent_rmb_per_year >= 0),
  stipend_rmb_per_year    INTEGER NOT NULL DEFAULT 6000 CHECK (stipend_rmb_per_year >= 0),
  official_college_url    TEXT NOT NULL,
  verified_at             TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS pg_baoyan_batches (
  id                      TEXT PRIMARY KEY NOT NULL,
  program_id              TEXT NOT NULL REFERENCES pg_programs(id),
  intake_year             INTEGER NOT NULL,
  stage                   TEXT NOT NULL CHECK (stage IN ('summer_camp', 'pre_tuimian', 'sept_tuimian', 'special_plan')),
  season_mode             TEXT NOT NULL CHECK (season_mode IN ('active_selection', 'cancelled_shifted_to_pre', 'lecture_no_offer', 'jiutui_friendly')),
  youying_validity        TEXT NOT NULL CHECK (youying_validity IN ('iron_offer', 'ranked_waitlist', 'bonus_or_pass_screen', 'lecture_only', 'unknown')),
  tier_rank_bar_json      TEXT NOT NULL CHECK (json_valid(tier_rank_bar_json)),
  min_cet6_score          INTEGER,
  coding_test_policy      TEXT NOT NULL CHECK (coding_test_policy IN ('none', 'hard_gate_acm', 'ccf_csp_replaceable', 'light_coding')),
  assessment_format_json  TEXT NOT NULL CHECK (json_valid(assessment_format_json)),
  open_date               TEXT,
  deadline_date           TEXT,
  camp_start_date         TEXT,
  camp_end_date           TEXT,
  official_notice_url     TEXT NOT NULL,
  policy_quote            TEXT NOT NULL,
  corroboration_count     INTEGER NOT NULL DEFAULT 1,
  verified_at             TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS pg_kaoyan_admissions (
  id                        TEXT PRIMARY KEY NOT NULL,
  program_id                TEXT NOT NULL REFERENCES pg_programs(id),
  exam_year                 INTEGER NOT NULL,
  subj_politics_code        TEXT NOT NULL,
  subj_lang_code            TEXT NOT NULL,
  subj_math_or_pro1_code    TEXT NOT NULL,
  subj_pro2_code            TEXT NOT NULL,
  subj_pro2_name            TEXT NOT NULL,
  is_national_unified_pro   INTEGER NOT NULL CHECK (is_national_unified_pro IN (0, 1)),
  subject_changed_recent    INTEGER NOT NULL DEFAULT 0 CHECK (subject_changed_recent IN (0, 1)),
  subject_change_note       TEXT,
  prereq_course_tags_json   TEXT NOT NULL CHECK (json_valid(prereq_course_tags_json)),
  catalog_total_quota       INTEGER NOT NULL CHECK (catalog_total_quota >= 0),
  actual_tuimian_admitted   INTEGER,
  net_unified_quota         INTEGER NOT NULL CHECK (net_unified_quota >= 0),
  national_score_line       INTEGER,
  college_retest_line       INTEGER,
  admitted_score_min        INTEGER,
  admitted_score_median     INTEGER,
  admitted_score_p75        INTEGER,
  admitted_score_max        INTEGER,
  retest_candidate_count    INTEGER,
  first_choice_admitted_cnt INTEGER,
  retest_ratio              REAL,
  init_vs_retest_weight     TEXT NOT NULL,
  first_choice_protection   TEXT NOT NULL CHECK (first_choice_protection IN ('strong', 'normal', 'weak_prefers_transfer', 'unknown')),
  accepts_transfer_usual    INTEGER NOT NULL DEFAULT 0 CHECK (accepts_transfer_usual IN (0, 1)),
  transfer_lock_hours       INTEGER CHECK (transfer_lock_hours IS NULL OR transfer_lock_hours BETWEEN 1 AND 36),
  escape_pod_program_ids_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(escape_pod_program_ids_json)),
  official_source_url       TEXT NOT NULL,
  source_quote              TEXT NOT NULL,
  verified_at               TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS pg_cases (
  id                    TEXT PRIMARY KEY NOT NULL,
  applicant_group_id    TEXT,
  program_id            TEXT NOT NULL REFERENCES pg_programs(id),
  track                 TEXT NOT NULL CHECK (track IN ('baoyan', 'kaoyan')),
  cycle_year            INTEGER NOT NULL,
  outcome               TEXT NOT NULL CHECK (outcome IN (
    'baoyan_iron_offer', 'baoyan_waitlist_admitted', 'baoyan_camp_rejected_at_retest', 'baoyan_bar_rejected', 'baoyan_youying_pigeoned',
    'kaoyan_first_admitted', 'kaoyan_retest_eliminated', 'kaoyan_transfer_admitted'
  )),
  undergrad_tier        TEXT NOT NULL CHECK (undergrad_tier IN ('c9', '985', '211', 'double_first_class', 'provincial_key', 'regular_undergrad', 'unknown')),
  undergrad_tag         TEXT NOT NULL,
  undergrad_major       TEXT NOT NULL,
  major_family          TEXT NOT NULL,
  rank_percent          REAL CHECK (rank_percent IS NULL OR (rank_percent > 0 AND rank_percent <= 100)),
  cet6_score            INTEGER,
  kaoyan_init_score     INTEGER,
  kaoyan_sub_scores     TEXT,
  waitlist_note         TEXT,
  highlights_json       TEXT NOT NULL CHECK (json_valid(highlights_json)),
  key_takeaway          TEXT NOT NULL,
  source_channel        TEXT NOT NULL CHECK (source_channel IN ('github_open', 'feiyue_manual', 'nowcoder', 'bilibili_edu', 'zhihu_snippet', 'xhs_snippet')),
  source_url            TEXT NOT NULL,
  simhash64             TEXT NOT NULL CHECK (length(simhash64) = 16),
  verified_at           TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS pg_lab_signals (
  id                    TEXT PRIMARY KEY NOT NULL,
  program_id            TEXT NOT NULL REFERENCES pg_programs(id),
  group_or_direction    TEXT NOT NULL,
  recent_3y_works_cnt   INTEGER NOT NULL DEFAULT 0,
  activity_level        TEXT NOT NULL CHECK (activity_level IN ('high_active', 'steady', 'low_recent')),
  research_topics_json  TEXT NOT NULL CHECK (json_valid(research_topics_json)),
  matched_skill_ids_json TEXT NOT NULL CHECK (json_valid(matched_skill_ids_json)),
  industry_joint_note   TEXT,
  official_faculty_url  TEXT NOT NULL,
  verified_at           TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS pg_special_tracks (
  id                    TEXT PRIMARY KEY NOT NULL,
  name_zh               TEXT NOT NULL,
  typical_rank_relax    TEXT NOT NULL,
  eligible_families_json TEXT NOT NULL CHECK (json_valid(eligible_families_json)),
  application_window    TEXT NOT NULL,
  commitment_and_pros   TEXT NOT NULL,
  official_policy_url   TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS pg_crawl_runs (
  run_id                TEXT PRIMARY KEY NOT NULL,
  started_at            TEXT NOT NULL,
  finished_at           TEXT,
  status                TEXT NOT NULL CHECK (status IN ('running', 'completed', 'partial_ok', 'failed')),
  notices_scanned       INTEGER NOT NULL DEFAULT 0,
  publicity_distilled   INTEGER NOT NULL DEFAULT 0,
  cases_upserted        INTEGER NOT NULL DEFAULT 0,
  pii_or_scams_blocked  INTEGER NOT NULL DEFAULT 0,
  summary_json          TEXT CHECK (summary_json IS NULL OR json_valid(summary_json))
) STRICT;

CREATE INDEX IF NOT EXISTS idx_pg_prog_fam ON pg_programs(major_family, degree_type, dorm_policy);
CREATE INDEX IF NOT EXISTS idx_pg_prog_uni ON pg_programs(university_id, major_family);
CREATE INDEX IF NOT EXISTS idx_pg_by_stage ON pg_baoyan_batches(program_id, stage, deadline_date);
CREATE INDEX IF NOT EXISTS idx_pg_ky_prog ON pg_kaoyan_admissions(program_id, exam_year DESC);
CREATE INDEX IF NOT EXISTS idx_pg_case_lookup ON pg_cases(program_id, track, undergrad_tier, outcome);
CREATE INDEX IF NOT EXISTS idx_pg_case_group ON pg_cases(applicant_group_id);
