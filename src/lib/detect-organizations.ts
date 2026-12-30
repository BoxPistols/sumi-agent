/**
 * 勤務先などの会社名の検出
 *
 * 「株式会社」「銀行」「病院」のように、組織と分かる語が付いた名前だけを対象にする。
 * 見つかった会社は、本文の別の場所に「株式会社」なしで書かれた名前も対象に加える。
 * 組織を示す語がどこにも付かない略称は検出できない（確認画面で本文を選んで追加する）。
 */
import type { AppDetection } from '@/lib/redact-engine'

const FORM =
  '株式会社|有限会社|合同会社|合資会社|合名会社|医療法人(?:社団|財団)?|社会福祉法人|学校法人|(?:一般|公益)(?:社団|財団)法人|(?:特定非営利活動|NPO)法人|独立行政法人|監査法人|税理士法人|[（(][株有][）)]|㈱|㈲'
/** 名前に使う文字。助詞の「は」「に」などを巻き込まないよう、ひらがなは別に扱う */
const CORE = '[\\u4e00-\\u9fff々ァ-ヶーA-Za-zＡ-Ｚａ-ｚ0-9０-９＆&]'
const KANA_NAME = `(?!として|とし|である|でし|など|では|から|まで|への|という|とは|または|および|について|における|にて|には|その)[ぁ-ん]{2,8}${CORE}{1,12}`

const PREFIXED = new RegExp(
  `(?:${FORM})[ \\u3000]?(${CORE}(?:${CORE}|[・.\\-](?=${CORE})){1,23}|${KANA_NAME})`,
  'g',
)
const SUFFIXED = new RegExp(`(${CORE}(?:${CORE}|[・](?=${CORE})){1,23})[ \\u3000]?(?:${FORM})`, 'g')
const NAMED_KIND = new RegExp(
  `(${CORE}{2,20}(?:銀行|証券|信用金庫|病院|クリニック|ホールディングス))`,
  'g',
)
const ENGLISH =
  /([A-Z][\w&.-]*(?:[ ][A-Z][\w&.-]*){0,4}),?[ ](?:Inc|Co\.,?[ ]?Ltd|Ltd|LLC|Corp|Corporation|K\.K|GmbH)\b\.?/g

/** 名前のすぐ後ろに続きやすい、名前ではない語 */
const TRAILING =
  /(?:に?(?:入社|退社|入職|退職|転職|転籍|出向|在籍|在職中?|勤務|配属|設立|就業|常駐)|御中|様|殿|担当者?|代表取締役|人事部|営業部|本社|支社|支店)+$/
/** 日付や見出しが名前の前にくっついた分 */
const LEADING = /^(?:[0-9０-９]+[年月日])+|^(?:現在|勤務先|会社名|前職|現職|所属)(?=.{2})/

/** 会社名として単独で置き換えると、普通の文章まで消してしまう語 */
const COMMON =
  /^(?:銀行|証券|病院|クリニック|総合|大学|開発|営業|本社|グループ|サービス|システム|会社|企業|各社|当社|弊社|同社|他社|東京|大阪|京都|日本|神奈川|埼玉|千葉)$|^(?:(?:総合|大学|地域|地方|都市|市民|市立|県立|都立|国立|大手|外資系?|複数|担当|某)+)(?:銀行|証券|信用金庫|病院|クリニック)$/

export function detectOrganizations(text: string): AppDetection[] {
  const found = new Map<string, number>()
  const add = (value: string, at: number) => {
    const v = value.trim()
    if (v.length >= 3 && v.length <= 48 && !found.has(v)) found.set(v, at)
  }

  const cores = new Set<string>()
  const collect = (re: RegExp) => {
    for (const m of text.matchAll(re)) {
      const head = m[1].replace(LEADING, '')
      const core = head.replace(TRAILING, '')
      if (core.length < 2 || COMMON.test(core) || /^[0-9０-９]+$/.test(core)) continue
      // 前後の余分な語を除いた分だけ、元の表記から切り出す
      const coreAt = m[0].indexOf(m[1]) + (m[1].length - head.length)
      const suffix = m[0].slice(m[0].indexOf(m[1]) + m[1].length)
      const start = m[0].startsWith(m[1]) ? coreAt : 0
      const end = suffix ? m[0].length : coreAt + core.length
      add(m[0].slice(start, end), m.index + start)
      if (core.length >= 3) cores.add(core)
    }
  }
  collect(PREFIXED)
  collect(SUFFIXED)
  collect(NAMED_KIND)
  collect(ENGLISH)

  // 「株式会社」などを付けずに書かれた分
  let rest = text
  for (const v of [...found.keys()].sort((a, b) => b.length - a.length)) {
    rest = rest.split(v).join('\u0000')
  }
  for (const core of cores) {
    if (rest.includes(core)) add(core, text.indexOf(core))
  }

  return [...found].map(([value, at]) => ({
    id: `org_${at}_${value.length}`,
    type: 'ner_org',
    label: '会社名',
    category: 'organization',
    value,
    source: 'regex',
    confidence: 0.9,
    enabled: true,
  }))
}
