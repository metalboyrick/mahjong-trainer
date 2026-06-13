/**
 * About / Credits. Carries the mandatory CC-BY-SA 4.0 tile attribution, plus an
 * honest statement of what the engine does and does not do (AI strength, MCR
 * scoring coverage) so the trainer never overclaims to a real player.
 */
export function About() {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6">
      <p className="label-eyebrow">About this trainer</p>
      <h1 className="mt-2 font-display text-4xl text-bone-50">What this is, and what it isn&rsquo;t</h1>

      <div className="mt-8 space-y-8 text-bone-200/85 leading-relaxed">
        <section>
          <p>
            Mahjong Trainer is a single-hand practice table for two real rulesets — Hong Kong /
            Cantonese mahjong and Chinese Official (MCR / 国标). It is built for learning: you play a
            full hand against three AI opponents and get an itemised scoring breakdown at the end.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-2xl text-bone-50">Honest limitations</h2>
          <ul className="list-inside list-disc space-y-2">
            <li>
              <b>One hand, not a match.</b> Each game is a single hand. There is no dealer rotation,
              wind advance, or cumulative score across hands yet.
            </li>
            <li>
              <b>The AI is a sparring partner, not an expert.</b> It plays legally and sensibly —
              keeps its shanten low, claims when it helps, avoids feeding a just-melded tile — but it
              does not read your discards to infer your wait, plan toward a specific scoring pattern,
              or steer toward the variant minimum. In MCR it can reach a shape below the 8-point
              minimum and be unable to win.
            </li>
            <li>
              <b>MCR scoring is partial.</b> The engine recognises the common patterns but not the
              full 81-fan roster, and it applies only part of the official non-repeat exclusion rules.
              For simple hands the total is correct; for complex overlapping hands it is an
              approximation. Hong Kong values follow the rules doc&rsquo;s documented social default
              and are house-variable by nature.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 font-display text-2xl text-bone-50">Tile artwork credit</h2>
          <div className="rounded-xl border border-brass-600/30 bg-brass-500/5 p-5">
            <p>
              The tile faces are the &ldquo;MJ*.svg&rdquo; oblique mahjong tile set from Wikimedia
              Commons, created by the Commons user <b>Cangjie6</b>.
            </p>
            <p className="mt-3">
              Licensed under{' '}
              <a
                className="text-brass-400 underline underline-offset-2 hover:text-brass-300"
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noreferrer noopener"
              >
                Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
              </a>
              . The images are used as-is. CC BY-SA 4.0 is an attribution + share-alike copyleft
              license — not public domain.
            </p>
            <p className="mt-3 text-sm text-bone-300/70">
              Source category:{' '}
              <a
                className="text-brass-400 underline underline-offset-2"
                href="https://commons.wikimedia.org/wiki/Category:SVG_Oblique_illustrations_of_Mahjong_tiles"
                target="_blank"
                rel="noreferrer noopener"
              >
                SVG Oblique illustrations of Mahjong tiles
              </a>
            </p>
          </div>
        </section>

        <section>
          <h2 className="mb-2 font-display text-2xl text-bone-50">Rules sources</h2>
          <p>
            Rules, scoring values, and strategy are taken from the project&rsquo;s authoritative
            rules-and-strategy document, which web-verifies each value against the EMA Green Book
            (MCR), the World Mahjong Organization fan list, and the Hong Kong scoring references.
            Disputed or house-variable values are flagged as such in the learn pages rather than
            asserted as fact.
          </p>
        </section>
      </div>
    </div>
  );
}
