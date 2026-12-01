import { readFileSync } from 'node:fs';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const schema = JSON.parse(readFileSync(new URL('./postgrad.schema.json', import.meta.url), 'utf8'));
const ajv = addFormats(new Ajv({ strict: true }));
ajv.addSchema(schema);

// Strict Zero-PII patterns (CONST-PGR-02):
// 1. 15-digit Chinese postgraduate exam candidate number (e.g. 100014110000123, 144303000100088)
const EXAM_CANDIDATE_ID_RE = /(?<![0-9A-Za-z])(?:10|11|12|13|14|8\d|9\d)\d{13}(?![0-9A-Za-z])/;
// 2. 18-digit PRC Resident Identity Card number
const CN_ID_CARD_RE = /(?<![0-9A-Za-z])[1-6]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![0-9A-Za-z])/;
// 3. Mainland China mobile phone number
const CN_MOBILE_RE = /(?<![0-9A-Za-z])1[3-9]\d{9}(?![0-9A-Za-z])/;
// 4. Explicit candidate PII label leakage from raw publicity tables
const RAW_PII_LABEL_RE = /(?:考生姓名|准考证号|考生编号|身份证号)\s*[:：]\s*[\u4e00-\u9fa5A-Za-z0-9*]{2,}/;

const OFFICIAL_HOST_RE = /(?:^|\.)(?:[a-z0-9-]+\.(?:edu\.cn|ac\.cn|gov\.cn|org\.cn)|chsi\.com\.cn|cas\.cn|ucas\.ac\.cn|cass\.cn)$/i;

export function detectPostgradPii(value) {
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  if (!serialized) return null;
  if (EXAM_CANDIDATE_ID_RE.test(serialized)) return 'DETECTED_15_DIGIT_CANDIDATE_ID';
  if (CN_ID_CARD_RE.test(serialized)) return 'DETECTED_18_DIGIT_ID_CARD';
  if (CN_MOBILE_RE.test(serialized)) return 'DETECTED_MOBILE_PHONE';
  if (RAW_PII_LABEL_RE.test(serialized)) return 'DETECTED_RAW_CANDIDATE_NAME_OR_ID_FIELD';
  return null;
}

export function assertZeroPii(value, context = 'PostgradRecord') {
  const hit = detectPostgradPii(value);
  if (hit) {
    throw new Error(`${context} violated Zero-PII gate (${hit})`);
  }
}

export function assertPostgradShape(type, record) {
  const validate = ajv.getSchema(schema.$id + '#/$defs/' + type);
  if (!validate) throw new Error('Unknown postgrad contract: ' + type);
  if (!validate(record)) {
    const error = validate.errors[0];
    const field = error.params.missingProperty || error.params.additionalProperty;
    throw new Error(type + error.instancePath + (field ? '/' + field : '') + ' ' + error.message);
  }
  assertZeroPii(record, type);
}

export function assertOfficialPostgradUrl(rawUrl, fieldName = 'officialUrl', university = null) {
  let link;
  try {
    link = new URL(rawUrl);
  } catch {
    throw new Error(`${fieldName} must be a valid URL`);
  }
  if (!['https:', 'http:'].includes(link.protocol) || link.username || link.password) {
    throw new Error(`${fieldName} must use clean HTTP(S) protocol`);
  }
  const host = link.hostname.toLowerCase();
  if (university?.officialGsDomain) {
    const rootParts = university.officialGsDomain.toLowerCase().split('.');
    const rootDomain = rootParts.length >= 3 && (rootParts.at(-2) === 'edu' || rootParts.at(-2) === 'ac')
      ? rootParts.slice(-3).join('.')
      : rootParts.slice(-2).join('.');
    if (host === rootDomain || host.endsWith('.' + rootDomain) || OFFICIAL_HOST_RE.test(host)) {
      return;
    }
  }
  if (!OFFICIAL_HOST_RE.test(host)) {
    throw new Error(`${fieldName} (${host}) must belong to an official .edu.cn / .ac.cn / chsi.com.cn / gov.cn domain`);
  }
}

export function assertLogicalAdmissionStats(rec) {
  if (rec.actualTuimianAdmitted != null && rec.actualTuimianAdmitted > rec.catalogTotalQuota + 50) {
    throw new Error(`PgKaoyanAdmission ${rec.id}: actualTuimianAdmitted unreasonably exceeds catalogTotalQuota`);
  }
  const scores = [rec.admittedScoreMin, rec.admittedScoreMedian, rec.admittedScoreP75, rec.admittedScoreMax];
  if (scores.every(s => typeof s === 'number')) {
    if (!(rec.admittedScoreMin <= rec.admittedScoreMedian &&
          rec.admittedScoreMedian <= rec.admittedScoreP75 &&
          rec.admittedScoreP75 <= rec.admittedScoreMax)) {
      throw new Error(`PgKaoyanAdmission ${rec.id}: score quantiles must satisfy min <= median <= p75 <= max`);
    }
  }
}
