import { z } from 'zod'
import { belongings, cast, modes } from './run.js'
import { destinations, hideouts, rooms } from './map.js'

const action = z.enum([
  'MOVE_TO',
  'HIDE_ITEM',
  'BORROW_ITEM',
  'REQUEST_TRADE',
  'RETURN_ITEM',
  'DISTRACT',
  'GIVE_CLUE',
  'PILLOW_RAID',
])
const actor = z.enum(cast)
const item = z.enum(belongings)
const room = z.enum(rooms)
const site = z.enum(hideouts)
const dest = z.enum(Object.keys(destinations))
const option = z.strictObject({
  actor,
  action,
  item: item.optional(),
  target: z.union([site, dest]).optional(),
})
const short = z.string().max(170)
const history = z.array(short).max(5)
export const snapshotSchema = z.strictObject({
  event: z.enum(['opening', 'interaction', 'event']),
  mode: z.enum(modes),
  time: z.int().min(0).max(300),
  player: z.strictObject({
    room,
    extras: z.array(z.enum(['Power bank', 'Lost keys'])).max(2),
    recent: history,
  }),
  missing: z.array(z.strictObject({ item, owner: z.union([actor, site]) })).max(4),
  roommates: z
    .array(
      z.strictObject({
        id: actor,
        room,
        personality: short,
        goal: short,
        mood: short,
        trust: z.int().min(-1000).max(1000),
        holding: z.array(item).max(1),
        recent: history,
      }),
    )
    .length(4),
  options: z.array(option).min(1).max(24),
})
export type Snapshot = z.infer<typeof snapshotSchema>
export type Decision = z.infer<typeof option>
export const choiceSchema = z.strictObject({
  index: z.int().min(0).max(23),
  line: z
    .string()
    .trim()
    .min(1)
    .max(72)
    .regex(/^[^<>\u0000-\u001f]+$/),
})
export const replySchema = choiceSchema.extend({ provider: z.enum(['Gemini', 'Groq']) })
