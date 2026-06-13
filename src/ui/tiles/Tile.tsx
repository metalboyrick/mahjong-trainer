/**
 * The physical mahjong tile primitive.
 *
 * Renders a rounded "bone" tile body with the engine's face SVG inset, a subtle
 * bevel + contact shadow so it reads as a real object resting on felt. Falls
 * back to a typographic glyph if the SVG 404s (the engine notes warn assets may
 * be absent). Reads `assetPath` + tile types from the engine barrel only.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { assetPath, type Tile as EngineTile, type TileKind } from '../../engine';
import { tileName, tileFallbackGlyph } from './tileNames';

export type TileSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE: Record<TileSize, { w: string; h: string; pad: string; glyph: string }> = {
  xs: { w: 'w-7', h: 'h-9', pad: 'p-[2px]', glyph: 'text-base' },
  sm: { w: 'w-9', h: 'h-12', pad: 'p-[3px]', glyph: 'text-lg' },
  md: { w: 'w-11', h: 'h-[3.85rem]', pad: 'p-1', glyph: 'text-xl' },
  lg: { w: 'w-14', h: 'h-[4.9rem]', pad: 'p-1.5', glyph: 'text-2xl' },
};

interface TileProps {
  kind: TileKind;
  size?: TileSize;
  /** Selected / lifted (e.g. the tile you're about to discard). */
  selected?: boolean;
  /** Dimmed (e.g. not a legal action right now). */
  dimmed?: boolean;
  /** Render face-down (opponent concealed hand). */
  faceDown?: boolean;
  /** Lay flat & rotated, for discard rivers (purely cosmetic). */
  onClick?: () => void;
  disabled?: boolean;
  /** Extra ring for "this is the tile in question" (claims, winning tile). */
  highlight?: boolean;
  className?: string;
}

/** Internal: the face image with typographic fallback. */
function TileFace({ kind, glyphClass }: { kind: TileKind; glyphClass: string }) {
  const { t } = useTranslation('ui');
  const [broken, setBroken] = useState(false);
  if (broken) {
    const g = tileFallbackGlyph(kind);
    const isRedDragon = kind.group === 'dragon' && kind.dragon === 'red';
    const isGreenDragon = kind.group === 'dragon' && kind.dragon === 'green';
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center rounded-[3px] bg-bone-50 font-display leading-none ${glyphClass}`}
      >
        <span
          className={
            isRedDragon
              ? 'text-cinnabar'
              : isGreenDragon
                ? 'text-felt-600'
                : 'text-lacquer-900'
          }
        >
          {g.top}
        </span>
        {g.bottom && (
          <span className="mt-0.5 text-[0.6em] tracking-tight text-lacquer-700/70">
            {g.bottom}
          </span>
        )}
      </div>
    );
  }
  return (
    <img
      src={assetPath(kind)}
      alt={tileName(kind, t)}
      draggable={false}
      onError={() => setBroken(true)}
      className="h-full w-full select-none object-contain"
    />
  );
}

export function Tile({
  kind,
  size = 'md',
  selected = false,
  dimmed = false,
  faceDown = false,
  onClick,
  disabled = false,
  highlight = false,
  className = '',
}: TileProps) {
  const { t } = useTranslation('ui');
  const s = SIZE[size];
  const interactive = !!onClick && !disabled;

  const body = faceDown ? (
    <div className="h-full w-full rounded-[3px] bg-gradient-to-br from-felt-600 to-felt-800 ring-1 ring-inset ring-felt-500/40">
      <div className="h-full w-full rounded-[3px] bg-[radial-gradient(circle_at_50%_35%,rgba(217,178,95,0.25),transparent_60%)]" />
    </div>
  ) : (
    <TileFace kind={kind} glyphClass={s.glyph} />
  );

  const Comp = interactive ? 'button' : 'div';

  return (
    <Comp
      {...(interactive ? { onClick, type: 'button' as const } : {})}
      aria-label={faceDown ? t('tile.faceDown') : tileName(kind, t)}
      disabled={interactive ? disabled : undefined}
      className={[
        s.w,
        s.h,
        s.pad,
        'relative shrink-0 rounded-[6px]',
        // Bone body with a warm top highlight and a darker bottom edge (bevel).
        'bg-gradient-to-b from-bone-50 to-bone-200',
        'shadow-tile',
        // The 3D "thickness": a thin bottom border that reads as the tile edge.
        'border-b-2 border-bone-300/70',
        'transition-all duration-150 will-change-transform',
        interactive
          ? 'cursor-pointer hover:-translate-y-1.5 hover:shadow-tile-raised active:translate-y-0 active:shadow-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400'
          : '',
        selected ? '-translate-y-3 shadow-tile-raised ring-2 ring-brass-400' : '',
        highlight ? 'ring-2 ring-brass-400 ring-offset-2 ring-offset-felt-700' : '',
        dimmed ? 'opacity-45 saturate-50' : '',
        className,
      ].join(' ')}
    >
      <span className="block h-full w-full overflow-hidden rounded-[3px]">{body}</span>
    </Comp>
  );
}

/** Convenience wrapper that takes an engine Tile instance. */
export function TileInstance(props: Omit<TileProps, 'kind'> & { tile: EngineTile }) {
  const { tile, ...rest } = props;
  return <Tile kind={tile.kind} {...rest} />;
}
