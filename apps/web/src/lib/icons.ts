/**
 * Icon sources are external (never bundled): Nintendo art stays on the third party CDN.
 * Actor names line up with Chalmoro/BotW-Icons; anything missing degrades to a text tile.
 */
const CDN = "https://cdn.jsdelivr.net/gh/Chalmoro/BotW-Icons@main"

export function compendiumIcon(actor: string): string {
  return CDN + "/Compendium/" + actor + ".jpg"
}

export function armorIcon(armorKey: string): string {
  return CDN + "/Armor/" + armorKey + ".png"
}
