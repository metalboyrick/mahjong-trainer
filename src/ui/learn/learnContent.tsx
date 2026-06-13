/**
 * Learn-mode content. Sourced from docs/rules-and-strategy.md (the authoritative
 * project rules doc). All prose lives in the `tutorial` i18n namespace; this file
 * holds the structure, the real-tile examples, and the render helpers. Rich
 * fragments (embedded <b>, links) use react-i18next's <Trans>.
 *
 * Each section body is a small component that calls useTranslation, so switching
 * language re-renders it live. Section titles are resolved in Learn.tsx via
 * `sections.<id>`.
 */
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { Variant } from '../../engine';
import { TileStrip } from '../tiles/TileStrip';

export interface LearnSection {
  id: string;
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

/** Bold helper for <Trans> components arrays. */
const B = [<b />];

/* ------------------------------------------------------------------ */
/* Universal sections (shared by both variants)                        */
/* ------------------------------------------------------------------ */

function TilesBody() {
  const { t } = useTranslation('tutorial');
  return (
    <div className="space-y-6">
      <Lead>{t('tiles.lead')}</Lead>
      <div className="grid gap-4 md:grid-cols-3">
        <Example label={t('tiles.dotsLabel')} ids={['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9']} caption={t('tiles.dotsCaption')} />
        <Example label={t('tiles.bambooLabel')} ids={['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9']} caption={t('tiles.bambooCaption')} />
        <Example label={t('tiles.charsLabel')} ids={['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']} caption={t('tiles.charsCaption')} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Example label={t('tiles.windsLabel')} ids={['we', 'ws', 'ww', 'wn']} caption={t('tiles.windsCaption')} />
        <Example label={t('tiles.dragonsLabel')} ids={['dr', 'dg', 'dw']} caption={t('tiles.dragonsCaption')} />
      </div>
      <Example
        label={t('tiles.bonusLabel')}
        ids={['f1', 'f2', 'f3', 'f4', 's1', 's2', 's3', 's4']}
        caption={<Trans i18nKey="tiles.bonusCaption" ns="tutorial" components={B} />}
      />
      <Note>
        <Trans i18nKey="tiles.note" ns="tutorial" components={[<b />, <b />, <b />]} />
      </Note>
    </div>
  );
}

function MeldsBody() {
  const { t } = useTranslation('tutorial');
  return (
    <div className="space-y-6">
      <Lead>
        <Trans i18nKey="melds.lead" ns="tutorial" components={[<b />, <b />]} />
      </Lead>
      <div className="grid gap-4 md:grid-cols-2">
        <Example
          label={t('melds.chowLabel')}
          ids={['b3', 'b4', 'b5']}
          caption={<Trans i18nKey="melds.chowCaption" ns="tutorial" components={[<b />, <b />]} />}
        />
        <Example
          label={t('melds.pungLabel')}
          ids={['dr', 'dr', 'dr']}
          caption={<Trans i18nKey="melds.pungCaption" ns="tutorial" components={B} />}
        />
        <Example label={t('melds.kongLabel')} ids={['c8', 'c8', 'c8', 'c8']} caption={t('melds.kongCaption')} />
        <Example label={t('melds.pairLabel')} ids={['ww', 'ww']} caption={t('melds.pairCaption')} />
      </div>
      <Note>
        <Trans i18nKey="melds.note" ns="tutorial" components={[<b />, <b />, <b />]} />
      </Note>
    </div>
  );
}

function FlowBody() {
  const { t } = useTranslation('tutorial');
  const steps = [
    [t('flow.step1Title'), t('flow.step1Body')],
    [t('flow.step2Title'), t('flow.step2Body')],
    [t('flow.step3Title'), t('flow.step3Body')],
    [t('flow.step4Title'), t('flow.step4Body')],
    [t('flow.step5Title'), t('flow.step5Body')],
  ];
  return (
    <div className="space-y-5">
      <Lead>
        <Trans i18nKey="flow.lead" ns="tutorial" components={B} />
      </Lead>
      <ol className="space-y-3">
        {steps.map(([title, desc], i) => (
          <li key={i} className="flex gap-3 rounded-xl bg-black/15 p-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brass-500 font-mono text-sm text-lacquer-900">
              {i + 1}
            </span>
            <div>
              <div className="font-medium text-bone-50">{title}</div>
              <p className="text-sm text-bone-300/80">{desc}</p>
            </div>
          </li>
        ))}
      </ol>
      <Note tone="warn">
        <Trans i18nKey="flow.note" ns="tutorial" components={B} />
      </Note>
    </div>
  );
}

function WinningBody() {
  const { t } = useTranslation('tutorial');
  return (
    <div className="space-y-6">
      <Lead>
        <Trans i18nKey="winning.lead" ns="tutorial" components={B} />
      </Lead>
      <Example
        label={t('winning.standardLabel')}
        ids={['d2', 'd3', 'd4', 'b6', 'b7', 'b8', 'c5', 'c5', 'c5', 'we', 'we', 'we', 'dg', 'dg']}
        caption={t('winning.standardCaption')}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Example
          label={t('winning.sevenPairsLabel')}
          ids={['d2', 'd2', 'b4', 'b4', 'c1', 'c1', 'c9', 'c9', 'we', 'we', 'dr', 'dr', 'dw', 'dw']}
          caption={t('winning.sevenPairsCaption')}
        />
        <Example
          label={t('winning.thirteenLabel')}
          ids={['d1', 'd9', 'b1', 'b9', 'c1', 'c9', 'we', 'ws', 'ww', 'wn', 'dr', 'dg', 'dw', 'd1']}
          caption={t('winning.thirteenCaption')}
        />
      </div>
    </div>
  );
}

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
  const { t } = useTranslation('tutorial');
  return (
    <div className="overflow-hidden rounded-xl border border-bone-300/10">
      <table className="w-full text-sm">
        <thead className="bg-black/30 text-left text-[11px] uppercase tracking-wider text-bone-300/60">
          <tr>
            <th className="px-4 py-2">{t('scoring.patternHeader')}</th>
            <th className="px-4 py-2">{t('scoring.nameHeader')}</th>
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

function ScoringBody({ variant }: { variant: Variant }) {
  const { t } = useTranslation('tutorial');
  const limit = t('scoring.hk.limit');

  if (variant === 'hk') {
    const r = (k: string) => t(`scoring.hk.rows.${k}`);
    return (
      <div className="space-y-6">
        <Lead>
          <Trans i18nKey="scoring.hk.lead" ns="tutorial" components={[<b />, <b />]} />
        </Lead>
        <Note>{t('scoring.hk.note')}</Note>
        <PatternTable
          unit={t('score.unit.faan', { ns: 'ui' })}
          rows={[
            [r('all_chows'), '平糊', '1'],
            [r('concealed'), '門前清', '1'],
            [r('self_draw'), '自摸', '1'],
            [r('dragon_pung'), '箭刻', '1'],
            [r('wind_pung'), '門風 / 圈風刻', '1'],
            [r('half_flush'), '混一色', '3'],
            [r('all_triplets'), '對對糊', '3'],
            [r('small_three_dragons'), '小三元', '5'],
            [r('full_flush'), '清一色', '7'],
            [r('seven_pairs'), '七對', '4'],
            [r('great_three_dragons'), '大三元', '8'],
            [r('thirteen_orphans'), '十三幺', limit],
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Note>
            <Trans i18nKey="scoring.hk.flowerNote" ns="tutorial" components={B} />
          </Note>
          <Note>
            <Trans i18nKey="scoring.hk.paymentNote" ns="tutorial" components={B} />
          </Note>
        </div>
      </div>
    );
  }

  const r = (k: string) => t(`scoring.mcr.rows.${k}`);
  return (
    <div className="space-y-6">
      <Lead>
        <Trans i18nKey="scoring.mcr.lead" ns="tutorial" components={[<b />, <b />, <b />]} />
      </Lead>
      <Note>{t('scoring.mcr.note')}</Note>
      <PatternTable
        unit={t('score.unit.points', { ns: 'ui' })}
        rows={[
          [r('big_four_winds'), '大四喜', '88'],
          [r('big_three_dragons'), '大三元', '88'],
          [r('thirteen_orphans'), '十三幺', '88'],
          [r('four_concealed_pungs'), '四暗刻', '64'],
          [r('full_flush'), '清一色', '24'],
          [r('seven_pairs'), '七对', '24'],
          [r('pure_straight'), '清龙', '16'],
          [r('all_pungs'), '碰碰和', '6'],
          [r('half_flush'), '混一色', '6'],
          [r('all_chows'), '平和', '2'],
          [r('dragon_pung'), '箭刻', '2'],
          [r('chicken_hand'), '无番和', '8', t('scoring.mcr.chickenNote')],
          [r('flower'), '花牌', '1', t('scoring.mcr.flowerRowNote')],
        ]}
      />
      <Note>
        <Trans i18nKey="scoring.mcr.paymentNote" ns="tutorial" components={B} />
      </Note>
      <Note tone="warn">{t('scoring.mcr.scopeNote')}</Note>
    </div>
  );
}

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

function StrategyBody({ variant }: { variant: Variant }) {
  const { t } = useTranslation('tutorial');
  const variantName = t(variant === 'hk' ? 'variant.hk' : 'variant.mcr', { ns: 'ui' });

  const hkItems: Array<[string, ReactNode]> = [
    [t('strategy.hk.item1Title'), <Trans i18nKey="strategy.hk.item1Body" ns="tutorial" components={[<b />, <b />]} />],
    [t('strategy.hk.item2Title'), t('strategy.hk.item2Body')],
    [t('strategy.hk.item3Title'), t('strategy.hk.item3Body')],
    [t('strategy.hk.item4Title'), t('strategy.hk.item4Body')],
    [t('strategy.hk.item5Title'), t('strategy.hk.item5Body')],
  ];
  const mcrItems: Array<[string, ReactNode]> = [
    [t('strategy.mcr.item1Title'), <Trans i18nKey="strategy.mcr.item1Body" ns="tutorial" components={[<b />, <b />, <b />]} />],
    [t('strategy.mcr.item2Title'), <Trans i18nKey="strategy.mcr.item2Body" ns="tutorial" components={B} />],
    [t('strategy.mcr.item3Title'), t('strategy.mcr.item3Body')],
    [t('strategy.mcr.item4Title'), t('strategy.mcr.item4Body')],
    [t('strategy.mcr.item5Title'), t('strategy.mcr.item5Body')],
  ];

  return (
    <div className="space-y-6">
      <Lead>
        <Trans i18nKey="strategy.lead" ns="tutorial" values={{ variant: variantName }} components={B} />
      </Lead>

      {variant === 'hk' ? <StrategyList items={hkItems} /> : <StrategyList items={mcrItems} />}

      <div>
        <h4 className="mb-2 font-display text-lg text-bone-50">{t('strategy.mistakesTitle')}</h4>
        <ul className="list-inside list-disc space-y-1 text-sm text-bone-200/85">
          <li>{t('strategy.mistake1')}</li>
          <li>{t('strategy.mistake2')}</li>
          <li>{t('strategy.mistake3')}</li>
          <li>{t('strategy.mistake4')}</li>
          <li>{t('strategy.mistake5')}</li>
        </ul>
      </div>
    </div>
  );
}

export const LEARN_SECTIONS: LearnSection[] = [
  { id: 'tiles', body: () => <TilesBody /> },
  { id: 'melds', body: () => <MeldsBody /> },
  { id: 'flow', body: () => <FlowBody /> },
  { id: 'winning', body: () => <WinningBody /> },
  { id: 'scoring', body: (variant) => <ScoringBody variant={variant} /> },
  { id: 'strategy', body: (variant) => <StrategyBody variant={variant} /> },
];
