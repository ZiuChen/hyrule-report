# Icons

We never bundle Nintendo art. The app stores **URLs only** and degrades to a dim tile
when an image 404s.

## Current: Chalmoro/BotW-Icons via jsDelivr

```
https://cdn.jsdelivr.net/gh/Chalmoro/BotW-Icons@main/Compendium/<actor>.jpg
https://cdn.jsdelivr.net/gh/Chalmoro/BotW-Icons@main/Armor/Armor_001_Head.png
```

- Pro: filenames are the **actor names we already have**. Zero mapping table.
- Coverage: 408 compendium files (395 actor-named), 110 armour base icons + dye variants.
- Con: no license file, and jsDelivr honours DMCA — it can vanish. `@main` moves;
  pin a commit before a release.

## Alternative: Zelda Wiki CDN (more complete, needs a name table)

```
https://cdn.wikimg.net/en/zeldawiki/images/{md5[0]}/{md5[:2]}/BotW_Hyrule_Compendium_{Name}.png
https://cdn.wikimg.net/en/zeldawiki/images/{md5[0]}/{md5[:2]}/BotW_{ArmorName}_Icon.png
```

- Path is `md5(filename)`, so it can be computed client-side — no API call.
- 411 compendium files (~99.5% coverage), armour icons 144×144.
- Con: needs a display-name → filename table (~500 lines), and a few known renames
  (`Climber's Boots` is `Climbing Boots`, `Zora Armor` redirects to `Zora Tunic`).

## Rejected

- `static.wikia.nocookie.net`: works bare, but `/revision/latest` and `?cb=` 404. Fragile.
- `raw.githubusercontent.com`: acceptable-use rules forbid using it as a CDN.
- Zelda Dungeon: Cloudflare challenge, third-party `<img>` gets nothing.
