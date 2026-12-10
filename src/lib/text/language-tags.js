// Language tags as search engines read them in hreflang: an ISO 639-1
// language, then optionally an ISO 15924 script and an ISO 3166-1 region.
import { ToolError } from '#toolkit/tool-error.js'

export const LANGUAGES = new Set(
  (
    'aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co cr cs cu cv cy ' +
    'da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht ' +
    'hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky ' +
    'la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny ' +
    'oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss ' +
    'st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo ' +
    'za zh zu'
  ).split(' '),
)

export const REGIONS = new Set(
  (
    'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ ' +
    'BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM ' +
    'DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS ' +
    'GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN ' +
    'KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ ' +
    'MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM ' +
    'PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV ' +
    'SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI ' +
    'VN VU WF WS YE YT ZA ZM ZW'
  ).split(' '),
)

// Country codes people write where the language belongs, and the other way round.
const LANGUAGE_SLIPS = { jp: 'ja', cz: 'cs', dk: 'da', gr: 'el', cn: 'zh', ua: 'uk', iw: 'he' }
const REGION_SLIPS = { UK: 'GB', EN: 'GB', JA: 'JP', DA: 'DK', EL: 'GR', CS: 'CZ', ZH: 'CN' }

const meant = (code) => (code ? ` Did you mean “${code}”?` : '')

/**
 * A language tag such as "en", "en-GB" or "zh-Hant-TW", in its usual
 * spelling: "EN_gb" becomes "en-GB". Refuses codes that do not exist.
 */
export function readLanguageTag(text) {
  const parts = /^([a-z]+)(?:[-_]([a-z]{4}))?(?:[-_]([a-z]{2}|\d{3}))?$/i.exec(text.trim())
  if (!parts) {
    throw new ToolError(
      `“${text.trim()}” is not a language code. Write a language such as en, with a region such as en-GB or a script such as zh-Hant when it needs one.`,
    )
  }
  const language = parts[1].toLowerCase()
  if (!LANGUAGES.has(language)) {
    throw new ToolError(
      `“${parts[1]}” is not a two-letter language code (ISO 639-1).${meant(LANGUAGE_SLIPS[language])}`,
    )
  }
  const tag = [language]
  if (parts[2]) tag.push(parts[2][0].toUpperCase() + parts[2].slice(1).toLowerCase())
  if (parts[3]) {
    const region = parts[3].toUpperCase()
    if (!REGIONS.has(region)) {
      throw new ToolError(
        `“${parts[3]}” is not a two-letter country code (ISO 3166-1).${meant(REGION_SLIPS[region])}`,
      )
    }
    tag.push(region)
  }
  return tag.join('-')
}
