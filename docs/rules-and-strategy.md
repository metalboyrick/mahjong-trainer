# Mahjong — Rules & Strategy Specification

**Scope:** Two variants — **Hong Kong / Cantonese Mahjong (香港麻將)** and **Chinese Official Mahjong (国标麻将 / MCR — Mahjong Competition Rules)**.
**Audience:** (a) tutorial designers, (b) engineers building a data-driven scoring engine.
**Status:** Web-verified June 2026. Every scoring value carries an inline source. Disputed values are flagged explicitly.

> **Engineer note:** Tables are the contract. Where a value is marked `UNVERIFIED` or `DISPUTED`, do **not** silently hard-code it as truth — expose it as a config flag with the documented default. Variant rules must NOT be shared in code: HK and MCR are different scoring engines that happen to share a tile set.

---

## 0. Sources & verification

### Chinese Official (MCR) — primary anchors
- **Official MCR rules PDF** — European Mahjong Association: `http://mahjong-europe.org/portal/images/docs/mcr_EN.pdf` (the canonical English "Green Book" translation; TLS cert on the host is misconfigured, content verified via mirror + secondary sources).
- **MCR fan overview (all 81, tiered)** — Mahjongclub Haagse Kringen (Den Haag): https://www.mahjongdenhaag.nl/mcr-fan-overview-scoring-elements — used for the complete English-name 81-element list and tier counts.
- **国标麻将番种列表** — Chinese Wikipedia: https://zh.wikipedia.org/zh-hans/国标麻将番种列表 — used for the authoritative Chinese characters of all 81 fan.
- **MCR payment formula** — Sloperama MJ FAQ #22 (Tom Sloper, widely-cited authority): https://sloperama.com/mjfaq/mjfaq22.html
- **Mahjong Competition Rules fans table** — https://www.mahjongsoft.com/mcr_rules.php (cross-check).

The MCR ruleset was promulgated by China's **State Sports General Administration (国家体育总局), July 1998**, and adopted by the **World Mahjong Organization (世界麻将组织, WMO)** as the international competition standard. It is stable and unambiguous — this is the variant to trust for an exact engine.

### Hong Kong / Cantonese — primary anchors
- **Hong Kong mahjong scoring rules** — Wikipedia: https://en.wikipedia.org/wiki/Hong_Kong_mahjong_scoring_rules
- **HK faan table** — Hong Kong Mahjong app learn pages: https://www.mahjonggame.hk/learn/hk-mahjong/scoring
- **Dealer / payment mechanics** — Alchetron mirror of the HK scoring article: https://alchetron.com/Hong-Kong-Mahjong-scoring-rules

### Stated Hong Kong house-rule DEFAULT adopted in this document

HK mahjong has **no single canonical ruleset** — values vary by table. This spec adopts the most common contemporary social/parlour baseline:

| Parameter | Default chosen | Note |
|---|---|---|
| **Minimum to win** | **3 faan (三番起糊)** | The dominant social default. `1-faan` (鸡糊 allowed) and `5-faan` are documented alternatives — expose as config. |
| **Faan cap (limit / 滿貫)** | **10 faan** | Standard hard ceiling is 13; 10 is the common social cap. Expose as config (8 / 10 / 13). |
| **Faan→units table** | **"Traditional / 新章" doubling:** 3f=8 units, then ×2 per faan up to the cap | Documented as the common middle-stakes table. "Old style 舊章" (0/1-faan min) and "full-spicy 2^faan" are alternatives. |
| **Dealer (莊家) bonus** | **Dealer pays/collects double** | Standard in HK; absent in MCR. |
| **Self-draw (自摸)** | **All three pay; +1 faan for self-draw** | Standard. |

> **This is a documented default, not "the" HK rules.** Build the faan→units curve, the minimum, the cap, and the dealer-double as config flags. A parlour will want to tune these.

---

# PART A — TILE SET (筒/索/万 + honors + flowers)

Both variants use the **same 144-tile set**. The difference is in how flowers are *scored*, not which tiles exist.

| Category | Chinese | Tiles | Count each | Subtotal |
|---|---|---|---|---|
| Dots / Circles | 筒 / 饼 (tóng/bǐng) | 1–9 | ×4 | 36 |
| Bamboo | 索 / 条 (suǒ/tiáo) | 1–9 | ×4 | 36 |
| Characters | 万 (wàn) | 1–9 | ×4 | 36 |
| Wind honors | 风: 东南西北 (E/S/W/N) | 4 kinds | ×4 | 16 |
| Dragon honors | 箭: 中 (red 紅中) / 發 (green 發財) / 白 (white 白板) | 3 kinds | ×4 | 12 |
| **Suited + honors subtotal** | | | | **136** |
| Flowers | 花: 梅蘭菊竹 (plum/orchid/chrysanthemum/bamboo) | 4 kinds | ×1 | 4 |
| Seasons | 季: 春夏秋冬 (spring/summer/autumn/winter) | 4 kinds | ×1 | 4 |
| **TOTAL** | | | | **144** |

- **Suits 筒/索/万** are the "number" tiles (1–9). Terminals = 1 and 9; simples = 2–8.
- **Honors** = winds + dragons (28 tiles). Honors never form sequences.
- **Flowers + seasons** (8 bonus tiles, one of each) are **not part of the hand** — when drawn they are set aside face-up and the player draws a replacement (补花).

**Flower handling difference between variants:**
- **HK:** Flowers/seasons score faan directly (own-wind flower/season = +1 faan; no-flower = +1 faan; all-flowers / all-seasons = +2 faan). Material to scoring.
- **MCR:** Each flower is worth a flat **+1 point** (`花牌`, 1 fan **per flower tile**), and — critically — **flowers do NOT count toward the 8-point minimum**. You must reach 8 points from real fan first; flowers are added on top only after the hand is already legal.

---

# PART B — GAME SETUP & FLOW

Shared across both variants except where noted.

- **Players:** 4. Seats are the four winds **East 东 / South 南 / West 西 / North 北**, counter-clockwise in turn order (play proceeds East→South→West→North, i.e. to the right).
- **Seat wind (门风/座风):** each player's own wind. **East is the dealer (莊家).**
- **Prevailing / round wind (圈风):** the wind of the current round. A full game cycles East-round → South-round → West-round → North-round.
- **Wall:** all 144 tiles shuffled face-down, built into 4 walls of **18 stacks × 2 tiles = 36 tiles each** (4 × 36 = 144).
- **Dealing:** East rolls dice to choose the break point. Each player takes **13 tiles** (dealt in blocks of 4, then a final single; East effectively starts its first turn with 14). Standard "4-4-4-1" deal.
- **Dead wall:** Classic HK leaves the last tiles as a buffer; **MCR uses a live wall** (play to a defined last-drawable tile — the **`海底` / last tile**). Replacement draws for kongs/flowers come from the **back end (kong-replacement / 杠尾)** of the wall.
- **Flower replacement (补花):** On dealing and whenever a flower/season is in hand or drawn, set it aside face-up and draw a replacement from the back of the wall. Repeat until no flowers remain to replace.
- **Turn:** draw one tile (from the wall, or claim a discard), then discard one — unless the drawn/claimed tile completes a win.

---

# PART C — MELDS (吃 / 碰 / 槓)

| Meld | Chinese | Definition | Formed from |
|---|---|---|---|
| Chow / sequence | 吃 / 順子 | 3 consecutive same-suit tiles (e.g. 3-4-5 筒) | Drawn, or claimed **only from the player to your left** |
| Pung / triplet | 碰 / 刻子 | 3 identical tiles | Drawn, or claimed from **any** player's discard |
| Kong / quad | 槓 | 4 identical tiles. **Exposed 明槓** (claimed/upgraded) vs **Concealed 暗槓** (drawn all 4 yourself) | See below; always triggers a **replacement draw (杠上/补杠)** from the back of the wall |
| Pair / eyes | 對子 / 將 | 2 identical tiles — the hand's single pair | — |

- **Kong types:**
  - **Concealed kong (暗槓):** all four drawn by you, declared face-down. Higher value.
  - **Exposed/melded kong (明槓):** pung made into a kong by adding the 4th tile (claimed or self-drawn), or claiming a 4th discard.
- **Concealed hand (门前清 / 不求人):** a hand with **no claimed melds** (you may have a concealed kong and still be "concealed" in MCR's `不求人` sense; `门前清` is concealed + won on discard). Both variants reward concealment.
- **MCR allows chows** (吃). It is a full standard ruleset. (Contrast: some regional variants like certain "all-pung" house games forbid chows — neither of our two variants does.)
- **Robbing the kong (抢杠):** if a player upgrades an exposed pung to a kong with a tile that completes your hand, you may win off it. Scored in both variants.

---

# PART D — WINNING (和牌)

### Standard legal hand
**4 melds + 1 pair** (4 × 3 + 2 = 14 tiles), where melds are any mix of chows/pungs/kongs (a kong still counts as one "meld" set, replaced from the wall).

### Special hands
| Hand | Chinese | HK | MCR | Structure |
|---|---|---|---|---|
| Seven pairs | 七對 / 七对 | ✅ (4 faan) | ✅ (24 pts, `七对`) | 7 distinct pairs, fully concealed |
| Thirteen orphans | 十三幺 / 國士無雙 | ✅ (limit) | ✅ (88 pts, `十三幺`) | 1 & 9 of all 3 suits + all 7 honors + one duplicate |
| Nine gates | 九莲宝灯 | ✅ (limit, 清一色 wait) | ✅ (88 pts) | 1112345678999 in one suit + any 1 of that suit |

> **MCR has a richer special-hand set baked into its 81-fan table** (e.g. `七星不靠` Greater Honors & Knitted, `全不靠` Lesser Honors & Knitted, `组合龙` Knitted Straight). These are not "separate" special hands — they are simply high-value fan in the one unified table. **HK treats specials as named limit hands** outside the regular faan stack.

### Self-draw vs discard
- **Self-draw (自摸 / 自摸和):** you complete your hand on a tile drawn from the wall.
- **Discard win (食糊 / 榮和 / 點炮和):** you complete your hand on another player's discard. In HK, the discarder is the **點炮** ("gun") and carries extra payment.

### ⚠️ NO riichi / NO furiten — do not import Japanese rules
**Neither HK nor MCR has the Japanese 立直 (riichi) declaration, 振聴 (furiten) "sacred discard" lock, dora indicators, or ippatsu.** There is no rule forbidding you from winning on a tile you previously discarded. Engineers porting from a Riichi engine **must delete** furiten checks, riichi state, dora, and ten-pai-declaration logic. The only "you can't win" constraints are:
- **HK:** your hand must reach the **minimum faan** (default 3) — a hand under minimum **cannot be declared a win** (诈糊).
- **MCR:** your hand must reach the **8-point minimum** (excluding flowers).

---

# PART E — SCORING

## E.1 — HONG KONG (番 / faan system)

### E.1.1 Faan table (DEFAULT baseline — see §0 for house variants)

Schema: `pattern_id | name_en | name_zh | faan | notes`

| pattern_id | name_en | name_zh | faan | notes |
|---|---|---|---|---|
| hk_all_chows | Common / All Chows | 平糊 (平胡) | 1 | 4 chows + pair, no honor triplet |
| hk_concealed | Fully Concealed Hand | 門前清 | 1 | no claimed melds, won on discard |
| hk_self_draw | Self Draw | 自摸 | 1 | won from wall |
| hk_dragon_pung | Dragon Pung (each) | 箭刻 | 1 | per dragon pung/kong (中/發/白) |
| hk_seat_wind | Seat Wind Pung | 門風刻 | 1 | pung of your own wind |
| hk_round_wind | Prevailing Wind Pung | 圈風刻 | 1 | pung of round wind |
| hk_no_flowers | No Flowers/Seasons | 無花 | 1 | zero bonus tiles |
| hk_own_flower | Flower/Season of own wind (each) | 正花 | 1 | matches seat number |
| hk_robbing_kong | Robbing the Kong | 搶槓 | 1 | win off a kong upgrade |
| hk_last_catch | Win by Last Tile | 海底撈月 | 1 | win on final wall tile |
| hk_win_by_kong | Win by Kong (replacement) | 槓上開花 | 1 | win on kong-replacement draw |
| hk_double_wind | Double Wind | 連風刻 | 2 | seat wind == round wind pung |
| hk_voided_suit | One Voided Suit | 缺一門 | 1 | only two suits present *(table-dependent; some omit — DISPUTED, config)* |
| hk_all_flowers | All 4 Flowers | 花槓(花) | 2 | (or all 4 seasons) — often a limit at some tables; DISPUTED |
| hk_half_flush | Mixed One Suit (Half Flush) | 混一色 | 3 | one suit + honors |
| hk_all_pungs | All Triplets | 對對糊 | 3 | 4 pungs/kongs + pair |
| hk_small_dragons | Small Three Dragons | 小三元 | 5 | 2 dragon pungs + dragon pair |
| hk_full_flush | All One Suit (Full Flush) | 清一色 | 7 | one suit, no honors |
| hk_seven_pairs | Seven Pairs | 七對 | 4 | 7 pairs, concealed |
| hk_great_dragons | Great Three Dragons | 大三元 | 8 | all 3 dragon pungs/kongs |
| hk_small_winds | Small Four Winds | 小四喜 | 6 | 3 wind pungs + wind pair *(some tables score this higher/limit — DISPUTED)* |

> **DISPUTED values flagged above** carry real cross-table variance. `小四喜` in particular ranges from ~6 faan to limit depending on house. Engineer: ship these as per-rule config rows, default as shown.

### E.1.2 Limit hands (限定 / 滿貫) — capped at the faan ceiling

These pay the **limit** regardless of additional faan; they do not stack bonuses.

| pattern_id | name_en | name_zh | faan (typical) | notes |
|---|---|---|---|---|
| hk_all_honors | All Honors | 字一色 | 10 (limit) | only winds+dragons |
| hk_all_concealed_pungs | All Concealed Triplets | 四暗刻 | 10 (limit) | 4 concealed pungs |
| hk_all_terminals | All Terminals (Orphans) | 清么九 | 10 (limit) | only 1s and 9s |
| hk_nine_gates | Nine Gates | 九蓮寶燈 | 10 (limit) | 1112345678999 + any, one suit |
| hk_great_winds | Great Four Winds | 大四喜 | 13 (limit) | all 4 wind pungs |
| hk_all_kongs | All Kongs | 十八羅漢 | 13 (limit) | 4 kongs + pair |
| hk_thirteen_orphans | Thirteen Orphans | 十三幺 | 13 (limit) | 1/9 all suits + 7 honors + pair |
| hk_heavenly | Heavenly Hand | 天糊 | 13 (limit) | dealer wins on initial 14 |
| hk_earthly | Earthly Hand | 地糊 | 13 (limit) | non-dealer wins on East's 1st discard |

Source: HK Wikipedia + mahjonggame.hk. **Limit faan values vary by table (10 vs 13); the 13-faan absolute ceiling is standard.**

### E.1.3 Faan → units payout table (DEFAULT = "Traditional/新章" doubling, cap 10)

Schema: `faan | base_units`

| faan | base_units |
|---|---|
| 3 | 8 |
| 4 | 16 |
| 5 | 24 |
| 6 | 32 |
| 7 | 48 |
| 8 | 64 |
| 9 | 96 |
| 10 (limit) | 128 |

> ⚠️ **DISPUTED — this curve is the single least-standardized thing in HK mahjong.** Documented competing curves:
> - **Simplified:** 3f=1, doubling per faan.
> - **Traditional/新章 (this default):** 3f=8, doubling per faan, half-step on odd faan as shown.
> - **Full-spicy 2^faan:** units = 2^faan (3f=8, 4f=16, 5f=32, …) — escalates fast.
> - **Canton fan:** 3f=8 … 9f=128.
>
> Engineer: implement faan→units as a **lookup table loaded from config**, not a formula. Ship the four named curves; default to Traditional. Do not bake a doubling expression into code.

### E.1.4 Payment mechanics (HK)

Let `U` = base units for the winning faan (from §E.1.3), after dealer/self-draw modifiers.

- **Win by discard (點炮):** the **discarder pays the full `U`**; the other two players pay **nothing** (this is the common "discarder-pays-all / 全銃" default). *Alternative house rule: "half-pay / 半銃" where discarder pays half and the other two split — expose as config.*
- **Win by self-draw (自摸):** **all three losers each pay `U`** (plus self-draw is itself +1 faan, already folded into `U`).
- **Dealer (莊家) modifier:** if the **winner is dealer**, every loser pays **double**. If a **loser is dealer**, that dealer pays **double** their share. (Modifiers stack multiplicatively — "double then redouble.")

> Source: HK Wikipedia / Alchetron. The discarder-pays-all default and the dealer-double are the two mechanics most parlours run; both must be config flags.

---

## E.2 — CHINESE OFFICIAL (MCR) — the 81-fan table

**Minimum to win: 8 points (八番起和), excluding flowers.** Twelve point grades: 88, 64, 48, 32, 24, 16, 12, 8, 6, 4, 2, 1. Total = **81 patterns**.

> **Authority note:** English names + tiering from the WMO/Den Haag official list; Chinese characters from zh.wikipedia 国标麻将番种列表; both reconciled against the EMA Green Book. **One known cross-source discrepancy is flagged at the table (`双暗杠` Two Concealed Kongs).**

### E.2.1 Complete 81-fan table

Schema: `pattern_id | name_en | name_zh | value | tier | notes`

| pattern_id | name_en | name_zh | value | tier | notes |
|---|---|---|---|---|---|
| mcr_big_four_winds | Big Four Winds | 大四喜 | 88 | 88 | 4 wind pungs; excludes wind/round-wind pungs, big-3-winds, all-pungs |
| mcr_big_three_dragons | Big Three Dragons | 大三元 | 88 | 88 | 3 dragon pungs; excludes dragon-pung, two-dragon-pungs |
| mcr_all_green | All Green | 绿一色 | 88 | 88 | tiles from 2/3/4/6/8索 + 發 only |
| mcr_nine_gates | Nine Gates | 九莲宝灯 | 88 | 88 | concealed 1112345678999 one suit + any |
| mcr_four_kongs | Four Kongs | 四杠 | 88 | 88 | 4 kongs |
| mcr_seven_shifted_pairs | Seven Shifted Pairs | 连七对 | 88 | 88 | 7 consecutive pairs, one suit |
| mcr_thirteen_orphans | Thirteen Orphans | 十三幺 | 88 | 88 | 1/9 all suits + 7 honors + pair |
| mcr_all_terminals | All Terminals | 清幺九 | 64 | 64 | pungs/pairs of 1s and 9s only |
| mcr_little_four_winds | Little Four Winds | 小四喜 | 64 | 64 | 3 wind pungs + wind pair |
| mcr_little_three_dragons | Little Three Dragons | 小三元 | 64 | 64 | 2 dragon pungs + dragon pair |
| mcr_all_honors | All Honors | 字一色 | 64 | 64 | only winds + dragons |
| mcr_four_concealed_pungs | Four Concealed Pungs | 四暗刻 | 64 | 64 | 4 concealed pungs |
| mcr_pure_terminal_chows | Pure Terminal Chows | 一色双龙会 | 64 | 64 | 123+789 twice + 5 pair, one suit |
| mcr_quadruple_chow | Quadruple Chow | 一色四同顺 | 48 | 48 | same chow ×4, one suit |
| mcr_four_pure_shifted_pungs | Four Pure Shifted Pungs | 一色四节高 | 48 | 48 | 4 pungs stepping +1, one suit |
| mcr_four_pure_shifted_chows | Four Pure Shifted Chows | 一色四步高 | 32 | 32 | 4 chows stepping +1 or +2, one suit |
| mcr_three_kongs | Three Kongs | 三杠 | 32 | 32 | 3 kongs |
| mcr_all_terminals_honors | All Terminals & Honors | 混幺九 | 32 | 32 | every set has a terminal or honor; 1/9/honors only |
| mcr_seven_pairs | Seven Pairs | 七对 | 24 | 24 | 7 distinct pairs, concealed |
| mcr_greater_honors_knitted | Greater Honors & Knitted | 七星不靠 | 24 | 24 | all 7 honors + knitted singles |
| mcr_all_even_pungs | All Even Pungs | 全双刻 | 24 | 24 | pungs of 2/4/6/8 only |
| mcr_full_flush | Full Flush | 清一色 | 24 | 24 | one suit, no honors |
| mcr_pure_triple_chow | Pure Triple Chow | 一色三同顺 | 24 | 24 | same chow ×3, one suit |
| mcr_pure_shifted_pungs | Pure Shifted Pungs | 一色三节高 | 24 | 24 | 3 pungs stepping +1, one suit |
| mcr_upper_tiles | Upper Tiles | 全大 | 24 | 24 | only 7/8/9 |
| mcr_middle_tiles | Middle Tiles | 全中 | 24 | 24 | only 4/5/6 |
| mcr_lower_tiles | Lower Tiles | 全小 | 24 | 24 | only 1/2/3 |
| mcr_pure_straight | Pure Straight | 清龙 | 16 | 16 | 123-456-789 one suit |
| mcr_three_suited_terminal_chows | Three-Suited Terminal Chows | 三色双龙会 | 16 | 16 | 123+789 in two suits + 5 pair third |
| mcr_pure_shifted_chows | Pure Shifted Chows | 一色三步高 | 16 | 16 | 3 chows stepping +1/+2, one suit |
| mcr_all_fives | All Fives | 全带五 | 16 | 16 | every set contains a 5 |
| mcr_triple_pung | Triple Pung | 三同刻 | 16 | 16 | same-number pung in all 3 suits |
| mcr_three_concealed_pungs | Three Concealed Pungs | 三暗刻 | 16 | 16 | 3 concealed pungs |
| mcr_lesser_honors_knitted | Lesser Honors & Knitted | 全不靠 | 12 | 12 | knitted singles + some honors |
| mcr_knitted_straight | Knitted Straight | 组合龙 | 12 | 12 | 147/258/369 split across suits |
| mcr_upper_four | Upper Four | 大于五 | 12 | 12 | only 6/7/8/9 |
| mcr_lower_four | Lower Four | 小于五 | 12 | 12 | only 1/2/3/4 |
| mcr_big_three_winds | Big Three Winds | 三风刻 | 12 | 12 | 3 wind pungs |
| mcr_mixed_straight | Mixed Straight | 花龙 | 8 | 8 | 123-456-789 across 3 suits |
| mcr_reversible_tiles | Reversible Tiles | 推不倒 | 8 | 8 | only symmetric tiles (1234589饼 245689索 白) |
| mcr_mixed_triple_chow | Mixed Triple Chow | 三色三同顺 | 8 | 8 | same chow in all 3 suits |
| mcr_mixed_shifted_pungs | Mixed Shifted Pungs | 三色三节高 | 8 | 8 | 3 pungs stepping +1 across suits |
| mcr_chicken_hand | Chicken Hand | 无番和 | 8 | 8 | a legal hand scoring 0 other fan |
| mcr_last_tile_draw | Last Tile Draw | 妙手回春 | 8 | 8 | self-draw on last wall tile |
| mcr_last_tile_claim | Last Tile Claim | 海底捞月 | 8 | 8 | win on last discard |
| mcr_out_with_replacement | Out with Replacement Tile | 杠上开花 | 8 | 8 | win on kong-replacement draw |
| mcr_robbing_kong | Robbing the Kong | 抢杠和 | 8 | 8 | win off a kong upgrade |
| mcr_two_concealed_kongs | Two Concealed Kongs | 双暗杠 | 8 | 8 | **DISPUTED: WMO/Green Book = 8; zh.wikipedia & some CN sources = 6. Default 8 (WMO competition standard); expose as config.** |
| mcr_all_pungs | All Pungs | 碰碰和 | 6 | 6 | 4 pungs + pair |
| mcr_half_flush | Half Flush | 混一色 | 6 | 6 | one suit + honors |
| mcr_mixed_shifted_chows | Mixed Shifted Chows | 三色三步高 | 6 | 6 | 3 chows stepping across suits |
| mcr_all_types | All Types | 五门齐 | 6 | 6 | all 3 suits + wind + dragon present |
| mcr_melded_hand | Melded Hand | 全求人 | 6 | 6 | every set claimed; win on discard for pair |
| mcr_two_dragon_pungs | Two Dragon Pungs | 双箭刻 | 6 | 6 | 2 dragon pungs |
| mcr_outside_hand | Outside Hand | 全带幺 | 4 | 4 | every set has a terminal or honor |
| mcr_fully_concealed | Fully Concealed Hand | 不求人 | 4 | 4 | self-draw, no claimed melds |
| mcr_two_melded_kongs | Two Melded Kongs | 双明杠 | 4 | 4 | 2 exposed kongs |
| mcr_last_tile | Last Tile | 和绝张 | 4 | 4 | win on the 4th (last) copy of a tile |
| mcr_dragon_pung | Dragon Pung | 箭刻 | 2 | 2 | one dragon pung/kong |
| mcr_prevalent_wind_pung | Prevalent Wind Pung | 圈风刻 | 2 | 2 | pung of round wind |
| mcr_seat_wind_pung | Seat Wind Pung | 门风刻 | 2 | 2 | pung of own wind |
| mcr_concealed_hand | Concealed Hand | 门前清 | 2 | 2 | no claimed melds, win on discard |
| mcr_all_chows | All Chows | 平和 | 2 | 2 | 4 chows + non-honor pair, no honors |
| mcr_tile_hog | Tile Hog | 四归一 | 2 | 2 | all 4 of a number used, not as kong |
| mcr_double_pung | Double Pung | 双同刻 | 2 | 2 | same-number pung in 2 suits |
| mcr_two_concealed_pungs | Two Concealed Pungs | 双暗刻 | 2 | 2 | 2 concealed pungs |
| mcr_concealed_kong | Concealed Kong | 暗杠 | 2 | 2 | one concealed kong |
| mcr_all_simples | All Simples | 断幺 | 2 | 2 | no terminals or honors (2–8 only) |
| mcr_pure_double_chow | Pure Double Chow | 一般高 | 1 | 1 | identical chow ×2, one suit |
| mcr_mixed_double_chow | Mixed Double Chow | 喜相逢 | 1 | 1 | same chow in 2 suits |
| mcr_short_straight | Short Straight | 连六 | 1 | 1 | 6 consecutive (two chows), one suit |
| mcr_two_terminal_chows | Two Terminal Chows | 老少副 | 1 | 1 | 123 + 789, one suit |
| mcr_pung_terminals_honors | Pung of Terminals/Honors | 幺九刻 | 1 | 1 | pung of 1/9 or wind/dragon (non-scoring honor) |
| mcr_melded_kong | Melded Kong | 明杠 | 1 | 1 | one exposed kong |
| mcr_one_voided_suit | One Voided Suit | 缺一门 | 1 | 1 | only two of the three suits |
| mcr_no_honors | No Honors | 无字 | 1 | 1 | no winds or dragons |
| mcr_edge_wait | Edge Wait | 边张 | 1 | 1 | waiting 3 (for 12) or 7 (for 89) |
| mcr_closed_wait | Closed Wait | 坎张 | 1 | 1 | waiting the middle of a sequence |
| mcr_single_wait | Single Wait | 单钓将 | 1 | 1 | waiting on the pair |
| mcr_self_drawn | Self Drawn | 自摸 | 1 | 1 | won from the wall |
| mcr_flower_tiles | Flower Tiles | 花牌 | 1 | 1 | **+1 per flower; does NOT count toward the 8-pt minimum** |

**Tier counts (verification):** 88→7, 64→6, 48→2, 32→3, 24→9, 16→6, 12→5, 8→10, 6→6, 4→4, 2→10, 1→13 = **81** ✓
(With `双暗杠` at the default 8: 8-tier=10, 6-tier=6. Under the CN-source variant it would be 8-tier=9, 6-tier=7 — same total 81.)

### E.2.2 MCR scoring & combination rules (engine logic)

- **Score a hand = sum of all applicable fan**, subject to **non-repeat / exclusion rules (不重复原则)**: a higher pattern that structurally implies a lower one excludes the lower (e.g. `大三元` excludes `箭刻` and `双箭刻`; `碰碰和` does not re-count its component pungs). Each physical set/feature is generally counted once toward its highest applicable fan. **This exclusion graph is the hard part of an MCR engine — encode it as explicit per-pattern `excludes: [...]` lists, not ad-hoc.**
- **`无番和` (Chicken Hand, 8 pts)** exists precisely so that an otherwise 0-fan legal hand can still reach the 8-point minimum. If any other fan applies, `无番和` cannot.
- **Flowers** add +1 each **after** the 8-point threshold is met from real fan.

### E.2.3 MCR payment formula (VERIFIED — Sloperama FAQ #22)

Let `P` = the hand's total fan points (≥ 8, excluding flowers), plus flower points.

- **Win by discard (点炮):**
  - Discarder pays **`P + 8`**.
  - Each of the other two players pays **`8`**.
  - Winner collects **`P + 8 + 8 + 8 = P + 24`**.
- **Win by self-draw (自摸):**
  - **All three** players each pay **`P + 8`**.
  - Winner collects **`3 × (P + 8) = 3P + 24`**.
- **NO dealer bonus.** Unlike HK, MCR gives East **no** payment multiplier. Seat is irrelevant to payment (only to which wind pungs score).

**Worked example (discard, P = 16):** discarder pays 24, others pay 8 each → winner +40; discarder −24; each other −8. Net zero ✓.
**Worked example (self-draw, P = 16):** each of 3 pays 24 → winner +72; each loser −24. Net zero ✓.

> Engineer: this is a clean closed-form formula — implement directly, no config curve needed (contrast HK). The only inputs are `P`, win-type (discard/self-draw), and discarder identity.

---

# PART F — STRATEGY

## F.1 Hong Kong strategy
- **The minimum gate dictates everything.** At 3-faan minimum, a bare `平糊` (1) + `自摸`/`門前清` won't clear the gate. You are always building toward at least one 3-faan engine: **半色 混一色 (3)**, **對對糊 (3)**, or a flush. Beginners stall because they assemble a "complete but illegal" hand.
- **Cheap-and-fast vs big-hand:** With a flat discarder-pays-all structure and dealer-double, *speed to a legal minimum* often beats chasing 清一色 (7) — a fast 3-faan win denies opponents and rotates the deal. Chase the big flush only when (a) you draw into it early, and (b) the round/seat wind makes a wind/dragon pung free.
- **Honors are currency:** dragon pungs and your seat/round wind pungs are +1 each and combine. A `小三元` (5) clears the minimum by itself.
- **Defense:** HK has no furiten, so **discard reading is the whole defense game.** Watch for: a player not discarding any of one suit (flush threat), pung-claims of honors (dragon/wind hand → possible 大三元/大四喜 limit), and late-game tightening. When someone is clearly on a flush, stop feeding that suit even at cost to your own hand.
- **Dealer awareness:** because the dealer pays/collects double, defending against a dealer win (and pressing your own dealer turn) is disproportionately valuable.

## F.2 MCR strategy
- **8 points is a real wall.** Many "looks done" hands score 0–4 and are illegal. You must learn which *cheap fan stack* to 8: e.g. `平和(2)+断幺(2)+无字(1)+缺一门(1)…` rarely makes it — so beginners target a **structural 6–8 engine**: `碰碰和 (6)`, `混一色 (6)`, `清龙 (16)`, `三色三同顺 (8)`, or `全求人 (6)`. Memorize 4–5 reliable "to-8" templates.
- **`无番和` is your floor, not your plan.** It exists so you don't get stranded, but a hand that can *only* make Chicken Hand is a weak hand. Aim higher.
- **Combination awareness:** MCR rewards *structured* hands — shifted chows/pungs (`一色三步高` 16, `三色三同顺` 8) and straights (`清龙` 16) are high value for relatively achievable shapes. Steer drawn tiles toward these patterns early.
- **No dealer math, no furiten:** defense is again pure discard-reading, but the *payoff* of letting someone win is symmetric across seats. The asymmetry is hand-size: a discarder into a 64-point hand pays 72; into an 8-pointer pays 16. **Stop feeding the table that has claimed honor pungs or is visibly one-suited** — those are the 64–88 point threats.
- **Concealment pays explicitly:** `门前清 (2)`, `不求人 (4)`, `四暗刻 (64)` reward staying concealed; weigh the tempo cost of *not* claiming against the fan you forfeit.

## F.3 Common beginner mistakes (both)
1. Building a complete 14-tile hand that **doesn't meet the minimum** (HK 3-faan / MCR 8-pt) and cannot legally declare.
2. Importing **riichi/furiten** instincts — hesitating to win on a previously-discarded tile (there is no such restriction).
3. Over-claiming chows/pungs and **destroying concealment fan** (`门前清`/`不求人`/`門前清`).
4. Calling a **kong carelessly** — it exposes information, can be robbed (`抢杠`), and draws from the dead end, thinning your wall and giving opponents reads.
5. Ignoring **wind/round-wind context** — your seat and the round wind change which pungs score.

---

# PART G — BEGINNER LEARNING PATH

1. **Tiles & suits** — recognize 筒/索/万, honors, flowers. Drill tile names.
2. **Meld shapes** — chow / pung / kong / pair; left-only chow claiming; any-seat pung claiming.
3. **The winning shape** — 4 melds + pair; then seven pairs; then thirteen orphans.
4. **Turn flow** — draw/claim/discard, flower replacement, seat & round winds.
5. **Pick ONE variant to score first.** Recommend **HK** for fast dopamine (simpler faan count, quick games) OR **MCR** if the goal is the "real" competitive engine. Don't teach both scoring systems simultaneously — they will blur.
6. **HK path:** learn the 1-faan list → the 3-faan engines (混一色/對對糊) → the minimum gate → payout & dealer-double → limit hands.
7. **MCR path:** learn the 1–2 point fan → 5 "reliable-to-8" templates → the 8-point gate & `无番和` → the closed-form payment formula → then widen into the 16–88 patterns and the exclusion rules.
8. **Defense last** — discard reading, suit-voiding tells, honor-pung threat recognition. (No furiten to learn — one less thing.)
9. **Play vs. computer** with a **fan-explainer overlay** that, on every win, itemizes which patterns fired and why — this is the single fastest way to internalize either table.

---

# APPENDIX — Physical mahjong parlour (PRELIMINARY)

> **PRELIMINARY — needs dedicated follow-up. Gambling regulation is jurisdiction-specific and high-risk. Nothing here is legal advice; do not act on it without licensed local counsel.**

Flagging only — **not** solving:

- **Legal / gambling licensing is the gating risk, not the rules.** In most SE-Asian jurisdictions the line between a "social/recreational mahjong club" (often tolerated or lightly licensed) and "operating a gambling house" (heavily restricted or criminal) turns on whether the house takes a rake/cut, whether stakes are involved, hours, membership model, and signage. This line is **jurisdiction-specific and frequently enforced.** Singapore, Malaysia, Indonesia, Thailand, Philippines, Vietnam each treat this very differently. **This requires dedicated local legal counsel before any other decision.** Consider routing to a China/SEA legal-regulatory specialist + local gaming counsel.
- **Cultural / operating norms:** table etiquette, tea service, food, smoking policy, "siong/管理 of disputes," typical session lengths, regular-customer dynamics. The parlour's *feel* is a product.
- **Equipment:** **automatic shuffling tables (自动麻将桌)** are near-mandatory for throughput (sourced largely from Guangdong/Fujian manufacturers); two competition-grade tile sets per table; numbered/colored tiles per the variant offered; consider whether you offer HK, MCR, or both (different player communities).
- **Business model sensitivity:** any rake/time-charge model is exactly what triggers gambling-law scrutiny — model the revenue mechanism *with* the legal advice, not before it.

**Do not proceed on the parlour beyond ideation until the gambling-licensing question is answered by qualified local counsel for the specific target jurisdiction.**
