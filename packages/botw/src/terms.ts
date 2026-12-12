import type { Locale } from "./contract.js"

type Dict = Record<string, Record<Locale, string>>

/** Internal taxonomy terms (family / element / rank), translated literally. */
export const ENEMY_FAMILY: Dict = {
  Bokoblin: { en: "Bokoblin", "zh-CN": "波克布林", ja: "ボコブリン" },
  Moriblin: { en: "Moblin", "zh-CN": "莫力布林", ja: "モリブリン" },
  Lizalfos: { en: "Lizalfos", "zh-CN": "蜥蜴战士", ja: "リザルフォス" },
  Chuchu: { en: "Chuchu", "zh-CN": "丘丘", ja: "チュチュ" },
  Keese: { en: "Keese", "zh-CN": "奇斯", ja: "キース" },
  Octarock: { en: "Octorok", "zh-CN": "八爪怪", ja: "オクタロック" },
  AirOctarock: { en: "Sky Octorok", "zh-CN": "空中八爪怪", ja: "空オクタロック" },
  Wizzrobe: { en: "Wizzrobe", "zh-CN": "巫师", ja: "ウィズローブ" },
  Guardian: { en: "Guardian", "zh-CN": "守护者", ja: "ガーディアン" },
  Golem: { en: "Talus", "zh-CN": "岩石巨人", ja: "ロックゴーレム" },
  Giant: { en: "Hinox", "zh-CN": "西诺克斯", ja: "ヒノックス" },
  Sandworm: { en: "Molduga", "zh-CN": "莫尔德拉格", ja: "モルドラジーク" },
  SandwormR: { en: "Molduking", "zh-CN": "莫尔德王", ja: "モルドラジーク王" },
  Lynel: { en: "Lynel", "zh-CN": "莱尼尔", ja: "ライネル" },
  Assassin: { en: "Yiga Blademaster", "zh-CN": "依盖队剑士", ja: "イーガ団員" },
  GanonBeast: { en: "Calamity Ganon", "zh-CN": "灾厄加侬", ja: "厄災ガノン" },
  GanonGrudge: { en: "Malice", "zh-CN": "怨念", ja: "怨念" },
  Guardian_Mini: { en: "Guardian Scout", "zh-CN": "守护者侦察机", ja: "ガーディアン・スカウト" },
  ForestGiant: { en: "Stone Talus (Luminous)", "zh-CN": "岩石巨人（夜光）", ja: "ロックゴーレム（夜光）" },
  Golem_Fire: { en: "Igneo Talus", "zh-CN": "熔岩巨人", ja: "マグマゴーレム" },
  Golem_Ice: { en: "Frost Talus", "zh-CN": "冰雪巨人", ja: "コオリゴーレム" }
}

export const ELEMENT: Record<string, Record<Locale, string>> = {
  Fire: { en: "Fire", "zh-CN": "火", ja: "炎" },
  Ice: { en: "Ice", "zh-CN": "冰", ja: "氷" },
  Electric: { en: "Electric", "zh-CN": "电", ja: "電気" },
  Water: { en: "Water", "zh-CN": "水", ja: "水" },
  Wind: { en: "Wind", "zh-CN": "风", ja: "風" },
  Forest: { en: "Forest", "zh-CN": "森林", ja: "森" },
  Snow: { en: "Snow", "zh-CN": "雪", ja: "雪" },
  Desert: { en: "Desert", "zh-CN": "沙漠", ja: "砂漠" },
  Bone: { en: "Stalkoblin", "zh-CN": "骷髅", ja: "スケルトン" },
  Dark: { en: "Cursed", "zh-CN": "暗黑", ja: "呪い" },
  Gold: { en: "Silver", "zh-CN": "白银", ja: "白銀" }
}

export const RANK: Record<string, Record<Locale, string>> = {
  Junior: { en: "Red", "zh-CN": "红", ja: "赤" },
  Middle: { en: "Blue", "zh-CN": "蓝", ja: "青" },
  Senior: { en: "Black", "zh-CN": "黑", ja: "黒" },
  Little: { en: "Small", "zh-CN": "小型", ja: "小型" },
  Baby: { en: "Baby", "zh-CN": "幼体", ja: "幼体" },
  Mini: { en: "Mini", "zh-CN": "迷你", ja: "ミニ" },
  R: { en: "Royal", "zh-CN": "王族", ja: "王家" },
  "01": { en: "I", "zh-CN": "一", ja: "一" },
  "02": { en: "II", "zh-CN": "二", ja: "二" }
}

export const CATEGORY: Record<string, Record<Locale, string>> = {
  monster: { en: "Monsters", "zh-CN": "怪物", ja: "魔物" },
  creature: { en: "Creatures", "zh-CN": "动物", ja: "動物" },
  material: { en: "Materials", "zh-CN": "素材", ja: "素材" },
  weapon: { en: "Weapons", "zh-CN": "武器", ja: "武器" },
  treasure: { en: "Treasures", "zh-CN": "宝物", ja: "宝物" }
}

export function localise(dict: Record<string, Record<Locale, string>>, key: string, locale: Locale): string {
  const entry = dict[key]
  if (!entry) return key
  return entry[locale] ?? entry.en
}
