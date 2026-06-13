/**
 * About / Credits. Carries the mandatory CC-BY-SA 4.0 tile attribution, plus an
 * honest statement of what the engine does and does not do (AI strength, MCR
 * scoring coverage) so the trainer never overclaims to a real player.
 */
import { Trans, useTranslation } from 'react-i18next';

export function About() {
  const { t } = useTranslation('ui');
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6">
      <p className="label-eyebrow">{t('about.eyebrow')}</p>
      <h1 className="mt-2 font-display text-4xl text-bone-50">{t('about.title')}</h1>

      <div className="mt-8 space-y-8 text-bone-200/85 leading-relaxed">
        <section>
          <p>{t('about.intro')}</p>
        </section>

        <section>
          <h2 className="mb-2 font-display text-2xl text-bone-50">{t('about.limitsTitle')}</h2>
          <ul className="list-inside list-disc space-y-2">
            <li>
              <Trans i18nKey="about.limit1" ns="ui" components={[<b />]} />
            </li>
            <li>
              <Trans i18nKey="about.limit2" ns="ui" components={[<b />]} />
            </li>
            <li>
              <Trans i18nKey="about.limit3" ns="ui" components={[<b />]} />
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-2 font-display text-2xl text-bone-50">{t('about.artTitle')}</h2>
          <div className="rounded-xl border border-brass-600/30 bg-brass-500/5 p-5">
            <p>
              <Trans i18nKey="about.artBody1" ns="ui" components={[<b />]} />
            </p>
            <p className="mt-3">
              <Trans
                i18nKey="about.artBody2"
                ns="ui"
                components={[
                  <a
                    className="text-brass-400 underline underline-offset-2 hover:text-brass-300"
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noreferrer noopener"
                  />,
                ]}
              />
            </p>
            <p className="mt-3 text-sm text-bone-300/70">
              <Trans
                i18nKey="about.artSource"
                ns="ui"
                components={[
                  <a
                    className="text-brass-400 underline underline-offset-2"
                    href="https://commons.wikimedia.org/wiki/Category:SVG_Oblique_illustrations_of_Mahjong_tiles"
                    target="_blank"
                    rel="noreferrer noopener"
                  />,
                ]}
              />
            </p>
          </div>
        </section>

        <section>
          <h2 className="mb-2 font-display text-2xl text-bone-50">{t('about.rulesTitle')}</h2>
          <p>{t('about.rulesBody')}</p>
        </section>
      </div>
    </div>
  );
}
