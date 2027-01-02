import type { FormatName } from './tokens';

/** A burned-in caption. Times are seconds from the start of the composition. */
export type Cue = {
  from: number;
  to: number;
  text: string;
};

/**
 * Where the vertical crop should be looking, over time. Values between cues
 * are interpolated, so two cues with the same x hold still and a pair with
 * different x pans between them. Ignored by the 16:9 format, which shows the
 * whole frame anyway.
 */
export type FocusCue = {
  /** Seconds from the start of the footage. */
  at: number;
  /** 0 = crop to the left edge of the capture, 1 = the right edge. */
  x: number;
};

/** A labelled moment -- what the viewer is looking at right now. */
export type LowerThirdCue = {
  at: number;
  /** Seconds. Defaults to motion.lowerThirdHold. */
  duration?: number;
  title: string;
  detail?: string;
};

/**
 * A box drawn over the footage to hide something that must not be on screen,
 * such as the email address on the browser sign-in page. Position and size
 * are fractions of the capture (0-1), so the box stays on its target in both
 * formats, whatever the vertical crop is doing.
 */
export type RedactCue = {
  /** Seconds from the start of the footage. */
  from: number;
  to: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * Any CSS background, sampled from the footage around the target so the box
   * reads as blank page: a colour, or a gradient where a shadow falls across it.
   */
  fill: string;
};

/** A one-shot sound effect. */
export type SfxCue = {
  /**
   * Seconds from the start of the footage. Negative values land in the title
   * card; values past footageDurationInSeconds land in the end card.
   */
  at: number;
  /** Path relative to public/, e.g. 'sfx/whoosh.mp3'. */
  file: string;
  /** 0-1. Defaults to 0.4 so effects sit under the footage's own audio. */
  volume?: number;
};

/** A looping background bed under the whole episode. */
export type MusicBed = {
  /** Path relative to public/, e.g. 'music/bed.mp3'. */
  file: string;
  /** 0-1 at full level. Defaults to 0.12 -- a bed, not a track. */
  volume?: number;
};

export type EpisodeProps = {
  format: FormatName;
  /** Shown full-frame before the footage. */
  title: string;
  subtitle?: string;
  /**
   * Path to the captured screen recording, relative to public/.
   * Leave undefined to render the wrapper with a capture-spec placeholder --
   * useful for building an episode before it has been shot.
   */
  footage?: string;
  /** Seconds of footage to show. Required when footage is undefined. */
  footageDurationInSeconds: number;
  captions: Cue[];
  lowerThirds: LowerThirdCue[];
  /**
   * Optional camera move for the vertical cut. Omit to hold on FOCUS.panel
   * for the whole episode.
   */
  focus?: FocusCue[];
  /** Boxes that hide private details in the footage. */
  redact?: RedactCue[];
  /** Optional. Omit both and the episode renders silent, as before. */
  music?: MusicBed;
  sfx?: SfxCue[];
  endCard: {
    headline: string;
    url: string;
  };
};
