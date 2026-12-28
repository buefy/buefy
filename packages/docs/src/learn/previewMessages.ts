import type { CompiledModule } from './compileSfc'

/** The preview shows Buefy as an app gets it, which has no Ocean and Night like the docs. */
export type Theme = 'light' | 'dark'

/** From the docs to the preview. */
export type PreviewRequest =
    | { type: 'ping' }
    | { type: 'theme'; theme: Theme }
    | { type: 'run'; id: number; modules: CompiledModule[]; css: string }

/** From the preview to the docs. The reader's code could send them too, so don't trust them. */
export type PreviewReply =
    | { type: 'pong' }
    /** The code of this run comes next. */
    | { type: 'started'; id: number }
    /** The run is on screen, or failed and has sent the reason. */
    | { type: 'rendered'; id: number }
    | {
          type: 'problem'
          id: number
          kind: 'runtime' | 'missing' | 'warning'
          message: string
          /** Path of the file that it comes from. */
          file?: string
          /**
           * The guard that has stopped the code, see `addGuards()`. For `missing` the name of the
           * tag as it is in the template.
           */
          place?: string
      }
    /** Something of the last run remains, so the code needs a new frame. */
    | { type: 'leftovers'; id: number }
    /** Another page replaces the preview. */
    | { type: 'left' }
    /** The files of the runtime didn't load. */
    | { type: 'unavailable' }
    /** The reader moves the mouse here, or touches. In Chromium the docs don't hear of it. */
    | { type: 'pointer' }

const MAX_LENGTH = 2000

/** Returns the message with only the fields it should have, or `null` for anything else. */
export function readReply(data: unknown): PreviewReply | null {
    if (typeof data !== 'object' || data === null) return null
    const { type, id, kind, message, file, place } = data as Record<string, unknown>
    if (type === 'pong' || type === 'left' || type === 'unavailable' || type === 'pointer')
        return { type }
    if (typeof id !== 'number') return null
    if (type === 'started' || type === 'rendered' || type === 'leftovers') return { type, id }
    if (type !== 'problem') return null
    if (kind !== 'runtime' && kind !== 'missing' && kind !== 'warning') return null
    if (typeof message !== 'string') return null
    return {
        type,
        id,
        kind,
        message: message.slice(0, MAX_LENGTH),
        file: typeof file === 'string' ? file : undefined,
        place: typeof place === 'string' ? place : undefined,
    }
}
