/**
 * Learn-mode content. Sourced from docs/rules-and-strategy.md (the authoritative
 * project rules doc). Where the doc flags a value as DISPUTED / house-variable,
 * that is reflected honestly here rather than asserted as gospel.
 *
 * Content is structured data + small render helpers so both variants share the
 * universal sections (tiles, melds, flow) and diverge on scoring/strategy.
 */
import type { ReactNode } from 'react';
import type { Variant } from '../../engine';
import { TileStrip } from '../tiles/TileStrip';

export interface LearnSection {
  id: string;
  title: string;
  /** Render the section body; receives the active variant. */
  body: (variant: Variant) => ReactNode;
}

/* ------------------------------------------------------------------ */
/* Small presentational helpers                                        */
/* ------------------------------------------------------------------ */

export function Lead({ children }: { children: ReactNode }) {
  return <p className="max-w-[68ch] text-bone-200/90 leading-relaxed">{children}</p>;
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div
      className={[
        'rounded-xl border px-4 py-3 text-sm leading-relaxed',
        tone === 'warn'
          ? 'border-cinnabar/40 bg-cinnabar/10 text-bone-100'
          : 'border-brass-600/30 bg-brass-500/5 text-bone-200/90',
      ].join(' ')}
    >
      {children}
    </div>
  );
}

function Example({ label, ids, caption }: { label: string; ids: string[]; caption?: ReactNode }) {
  return (
    <div className="rounded-xl bg-black/20 p-4">
      <div className="mb-2 text-[11px] uppercase tracking-wider text-brass-400/80">{label}</div>
      <TileStrip ids={ids} size="md" />
      {caption && <p className="mt-2 text-sm text-bone-300/70">{caption}</p>}
    </div>
  );
}

const zh = (s: string) => <span className="text-bone-300/60">{s}</span>;

/* ------------------------------------------------------------------ */
/* Universal sections (shared by both variants)                        */
/* ------------------------------------------------------------------ */

const tilesSection: LearnSection = {
  id: 'tiles',
  title: 'The tiles',
  body: () => (
    <div className="space-y-6">
      <Lead>
        Both variants use the same 144-tile set. There are three numbered suits, two
        kinds of honor tile, and eight bonus tiles. Learn to read the three suits first —
        everything else follows.
      </Lead>
      <div className="grid gap-4 md:grid-cols-3">
        <Example label="Dots 筒" ids={['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9']} caption={<>Circles, 1–9. Four of each.</>} />
        <Example label="Bamboo 索" ids={['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9']} caption={<>Sticks, 1–9. (1 bamboo is the bird.)</>} />
        <Example label="Characters 萬" ids={['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']} caption={<>The 萬 (wàn) numerals, 1–9.</>} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Example label="Winds 風" ids={['we', 'ws', 'ww', 'wn']} caption={<>East {zh('東')}, South {zh('南')}, West {zh('西')}, North {zh('北')}. These never form sequences.</>} />
        <Example label="Dragons 箭" ids={['dr', 'dg', 'dw']} caption={<>Red {zh('中')}, Green {zh('發')}, White {zh('白')}. Honor tiles, like winds.</>} />
      </div>
      <Example
        label="Flowers & seasons (bonus)"
        ids={['f1', 'f2', 'f3', 'f4', 's1', 's2', 's3', 's4']}
        caption={
          <>
            Plum / Orchid / Chrysanthemum / Bamboo and Spring / Summer / Autumn / Winter — one of
            each. They are <b>not part of your hand</b>: when drawn, you set them aside face-up and
            draw a replacement. How they score differs by variant (see Scoring).
          </>
        }
      />
      <Note>
        <b>Terminals</b> are the 1s and 9s of a suit; <b>simples</b> are 2–8. <b>Honors</b> are
        winds + dragons. The terminal/honor distinction drives a lot of scoring, so it is worth
        learning early.
      </Note>
    </div>
  ),
};

const meldsSection: LearnSection = {
  id: 'melds',
  title: 'Melds: chow, pung, kong',
  body: () => (
    <div className="space-y-6">
      <Lead>
        A winning hand is built from four <b>melds</b> plus one <b>pair</b>. A meld is one of three
        shapes. How you are allowed to claim each one from another player&rsquo;s discard differs —
        this is a rule beginners get wrong constantly.
      </Lead>
      <div className="grid gap-4 md:grid-cols-2">
        <Example label="Chow 順子 — a run" ids={['b3', 'b4', 'b5']} caption={<>Three consecutive tiles of the <b>same suit</b>. Claimable from a discard <b>only by the player to the discarder&rsquo;s left</b>.</>} />
        <Example label="Pung 刻子 — a triplet" ids={['dr', 'dr', 'dr']} caption={<>Three identical tiles. Claimable from <b>any</b> player&rsquo;s discard.</>} />
        <Example label="Kong 槓 — a quad" ids={['c8', 'c8', 'c8', 'c8']} caption={<>Four identical tiles. Counts as one meld, and you draw a replacement tile when you declare it.</>} />
        <Example label="Pair 對子 — the eyes" ids={['ww', 'ww']} caption={<>Two identical tiles. Every standard hand has exactly one pair.</>} />
      </div>
      <Note>
        <b>Kong types matter for scoring.</b> A <b>concealed kong</b> (you drew all four yourself) is
        worth more than an <b>exposed kong</b> (made by claiming a discard or upgrading a pung).
        Declaring a kong also exposes information and can be &ldquo;robbed&rdquo; — call them with care.
      </Note>
    </div>
  ),
};

const flowSection: LearnSection = {
  id: 'flow',
  title: 'How a hand flows',
  body: () => (
    <div className="space-y-5">
      <Lead>
        Four players sit at the winds — East, South, West, North. East is the <b>dealer</b>. Play
        proceeds to the right. On your turn you take one tile and then discard one, unless the tile
        you took completes your hand.
      </Lead>
      <ol className="space-y-3">
        {[
          ['Draw or claim', 'Either draw the next wall tile, or claim the previous player’s discard to complete a meld.'],
          ['Flower replacement 补花', 'If you ever hold a flower or season, set it aside face-up and draw a replacement from the back of the wall. The trainer does this for you automatically.'],
          ['Discard', 'Choose a tile to throw out. Now the other three players each get a chance to claim it.'],
          ['Claims', 'A win beats a pung/kong, which beats a chow. Chow can only be claimed by the player to the discarder’s left. If nobody claims, play passes on.'],
          ['Win 和牌', 'Complete four melds + a pair (or a special hand) AND meet the variant minimum. You can win on your own draw (self-draw) or on a discard.'],
        ].map(([t, d], i) => (
          <li key={i} className="flex gap-3 rounded-xl bg-black/15 p-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brass-500 font-mono text-sm text-lacquer-900">
              {i + 1}
            </span>
            <div>
              <div className="font-medium text-bone-50">{t}</div>
              <p className="text-sm text-bone-300/80">{d}</p>
            </div>
          </li>
        ))}
      </ol>
      <Note tone="warn">
        <b>No riichi, no furiten.</b> Neither Hong Kong nor Chinese Official mahjong has the Japanese
        rules — there is no declaration to lock your hand, and nothing stops you winning on a tile you
        previously discarded. The only &ldquo;you can&rsquo;t win&rdquo; rule is the variant minimum.
      </Note>
    </div>
  ),
};

const winningSection: LearnSection = {
  id: 'winning',
  title: 'Winning shapes',
  body: () => (
    <div className="space-y-6">
      <Lead>
        The standard winning hand is <b>four melds + one pair</b> = 14 tiles. There are also two
        classic special shapes you should recognise.
      </Lead>
      <Example
        label="Standard: 4 melds + pair"
        ids={['d2', 'd3', 'd4', 'b6', 'b7', 'b8', 'c5', 'c5', 'c5', 'we', 'we', 'we', 'dg', 'dg']}
        caption={<>Two chows, two pungs, and a Green-dragon pair. Any mix of chows/pungs/kongs works.</>}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Example
          label="Seven Pairs 七對"
          ids={['d2', 'd2', 'b4', 'b4', 'c1', 'c1', 'c9', 'c9', 'we', 'we', 'dr', 'dr', 'dw', 'dw']}
          caption={<>Seven distinct pairs, fully concealed.</>}
        />
        <Example
          label="Thirteen Orphans 十三幺"
          ids={['d1', 'd9', 'b1', 'b9', 'c1', 'c9', 'we', 'ws', 'ww', 'wn', 'dr', 'dg', 'dw', 'd1']}
          caption={<>One of every terminal and honor, plus a duplicate of any one of them.</>}
        />
      </div>
    </div>
  ),
};

/* ------------------------------------------------------------------ */
/* Variant-specific scoring                                            */
/* ------------------------------------------------------------------ */

function PatternTable({
  rows,
  unit,
}: {
  rows: Array<[string, string, string, string?]>;
  unit: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-bone-300/10">
      <table className="w-full text-sm">
        <thead className="bg-black/30 text-left text-[11px] uppercase tracking-wider text-bone-300/60">
          <tr>
            <th className="px-4 py-2">Pattern</th>
            <th className="px-4 py-2">名</th>
            <th className="px-4 py-2 text-right">{unit}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-bone-300/8">
          {rows.map(([en, zhName, val, note], i) => (
            <tr key={i} className="odd:bg-black/10">
              <td className="px-4 py-2 text-bone-100">
                {en}
                {note && <div className="text-[11px] text-bone-300/50">{note}</div>}
              </td>
              <td className="px-4 py-2 text-bone-300/70">{zhName}</td>
              <td className="px-4 py-2 text-right font-mono text-brass-400">{val}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const scoringSection: LearnSection = {
  id: 'scoring',
  title: 'Scoring',
  body: (variant) =>
    variant === 'hk' ? (
      <div className="space-y-6">
        <Lead>
          Hong Kong scores in <b>faan</b> (番). You must reach the table minimum — this trainer uses
          the common <b>3-faan</b> minimum — or you cannot declare a win. Faan are then converted to
          payment units via a doubling table, capped at the limit (10 faan here).
        </Lead>
        <Note>
          HK mahjong has no single canonical ruleset. The values below are the documented social
          default from the project rules doc; the minimum (1 / 3 / 5), the cap (8 / 10 / 13), and the
          faan→units curve all vary by table and are meant to be configurable.
        </Note>
        <PatternTable
          unit="faan"
          rows={[
            ['All Chows (common)', '平糊', '1'],
            ['Fully Concealed', '門前清', '1'],
            ['Self Draw', '自摸', '1'],
            ['Dragon Pung (each)', '箭刻', '1'],
            ['Seat / Round Wind Pung', '門風 / 圈風刻', '1'],
            ['Half Flush', '混一色', '3'],
            ['All Triplets', '對對糊', '3'],
            ['Small Three Dragons', '小三元', '5'],
            ['Full Flush', '清一色', '7'],
            ['Seven Pairs', '七對', '4'],
            ['Great Three Dragons', '大三元', '8'],
            ['Thirteen Orphans', '十三幺', 'limit'],
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Note>
            <b>Flowers score directly</b> in HK: a flower/season of your own wind is +1 faan, having no
            flowers at all is +1 faan.
          </Note>
          <Note>
            <b>Payment:</b> on a discard win the discarder pays the whole amount (discarder-pays-all);
            on a self-draw all three losers pay. If the dealer is involved, that share doubles.
          </Note>
        </div>
      </div>
    ) : (
      <div className="space-y-6">
        <Lead>
          Chinese Official (MCR / 国标) scores in <b>points</b> from a fixed 81-pattern table. The
          minimum to win is <b>8 points</b>, and — importantly — <b>flowers do not count toward that
          8</b>. You must reach 8 from real patterns first.
        </Lead>
        <Note>
          MCR is a single, stable competition standard (promulgated 1998, adopted by the World Mahjong
          Organization). The point values are authoritative — unlike HK, there is no house variation to
          configure.
        </Note>
        <PatternTable
          unit="points"
          rows={[
            ['Big Four Winds', '大四喜', '88'],
            ['Big Three Dragons', '大三元', '88'],
            ['Thirteen Orphans', '十三幺', '88'],
            ['Four Concealed Pungs', '四暗刻', '64'],
            ['Full Flush', '清一色', '24'],
            ['Seven Pairs', '七对', '24'],
            ['Pure Straight', '清龙', '16'],
            ['All Pungs', '碰碰和', '6'],
            ['Half Flush', '混一色', '6'],
            ['All Chows', '平和', '2'],
            ['Dragon Pung', '箭刻', '2'],
            ['Chicken Hand (floor)', '无番和', '8', 'only when nothing else scores'],
            ['Flower (each)', '花牌', '1', 'does NOT count toward the 8-pt minimum'],
          ]}
        />
        <Note>
          <b>Payment (closed-form):</b> let P be the hand&rsquo;s points. On a discard, the discarder
          pays P+8 and the other two pay 8 each. On a self-draw, all three pay P+8. There is no dealer
          bonus in MCR.
        </Note>
        <Note tone="warn">
          Honest scope note: this trainer&rsquo;s engine implements the common MCR patterns but not the
          full 81-fan roster or the complete exclusion (&ldquo;non-repeat&rdquo;) lattice, so totals for
          complex overlapping hands are an approximation. Simple hands score correctly. See About.
        </Note>
      </div>
    ),
};

/* ------------------------------------------------------------------ */
/* Variant-specific strategy                                           */
/* ------------------------------------------------------------------ */

function StrategyList({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <div className="space-y-3">
      {items.map(([h, d], i) => (
        <div key={i} className="rounded-xl bg-black/15 p-4">
          <h4 className="font-display text-lg text-bone-50">{h}</h4>
          <p className="mt-1 text-sm leading-relaxed text-bone-200/85">{d}</p>
        </div>
      ))}
    </div>
  );
}

const strategySection: LearnSection = {
  id: 'strategy',
  title: 'Strategy',
  body: (variant) => (
    <div className="space-y-6">
      <Lead>
        Strategy advice below is drawn from the project rules doc and is specific to{' '}
        <b>{variant === 'hk' ? 'Hong Kong' : 'Chinese Official'}</b>. The single biggest beginner
        mistake in both variants is building a complete-looking hand that does not meet the minimum and
        cannot legally be declared.
      </Lead>

      {variant === 'hk' ? (
        <StrategyList
          items={[
            ['The minimum gate dictates everything', <>At a 3-faan minimum, a bare 平糊 + 自摸 won&rsquo;t clear the gate. Always build toward at least one 3-faan engine: a <b>half flush (混一色, 3)</b>, <b>all triplets (對對糊, 3)</b>, or a full flush.</>],
            ['Cheap-and-fast often beats the big hand', <>With discarder-pays-all and dealer-double, a fast legal 3-faan win denies opponents and rotates the deal. Chase 清一色 (7) only when you draw into it early.</>],
            ['Honors are currency', <>Dragon pungs and your seat/round wind pungs are +1 each and stack. A 小三元 clears the minimum by itself.</>],
            ['Defense = discard reading', <>No furiten means reading discards is the whole defensive game. If a player stops discarding one suit, suspect a flush and stop feeding it. Honor-pung claims can signal a 大三元 / 大四喜 limit hand.</>],
            ['Respect the dealer', <>Because the dealer pays and collects double, both defending against a dealer win and pressing your own dealer turn are worth more than usual.</>],
          ]}
        />
      ) : (
        <StrategyList
          items={[
            ['8 points is a real wall', <>Many &ldquo;looks done&rdquo; hands score 0–4 and are illegal. Memorise 4–5 reliable &ldquo;to-8&rdquo; templates: <b>碰碰和 (6)</b>, <b>混一色 (6)</b>, <b>清龙 (16)</b>, <b>三色三同顺 (8)</b>, <b>全求人 (6)</b>.</>],
            ['Chicken Hand is your floor, not your plan', <><b>无番和 (8)</b> exists so you don&rsquo;t get stranded with a 0-fan legal hand — but a hand that can only make Chicken Hand is weak. Aim higher.</>],
            ['MCR rewards structure', <>Shifted chows/pungs (一色三步高 16, 三色三同顺 8) and straights (清龙 16) are high value for achievable shapes. Steer your draws toward these early.</>],
            ['Concealment pays explicitly', <>门前清 (2), 不求人 (4), and 四暗刻 (64) reward staying concealed. Weigh the tempo cost of not claiming against the fan you forfeit.</>],
            ['Defense scales with hand size', <>No dealer math and symmetric payoffs, but a discarder into a 64-point hand pays 72. Stop feeding any table that has claimed honor pungs or is visibly one-suited — those are the 64–88 point threats.</>],
          ]}
        />
      )}

      <div>
        <h4 className="mb-2 font-display text-lg text-bone-50">Common beginner mistakes (both)</h4>
        <ul className="list-inside list-disc space-y-1 text-sm text-bone-200/85">
          <li>Completing a 14-tile hand that doesn&rsquo;t meet the minimum and can&rsquo;t be declared.</li>
          <li>Importing riichi/furiten instincts — hesitating to win on a previously-discarded tile.</li>
          <li>Over-claiming chows/pungs and destroying concealment fan (門前清 / 不求人).</li>
          <li>Calling a kong carelessly — it exposes information and can be robbed.</li>
          <li>Ignoring seat / round-wind context, which changes which pungs score.</li>
        </ul>
      </div>
    </div>
  ),
};

export const LEARN_SECTIONS: LearnSection[] = [
  tilesSection,
  meldsSection,
  flowSection,
  winningSection,
  scoringSection,
  strategySection,
];
