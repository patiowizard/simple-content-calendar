import { z } from 'zod'

const title = z.string().trim().min(1).max(60)
const date = z.iso
  .date()
  .min(10)
  .refine((d) => d >= '1000-01-01' && d <= '9999-12-31')
const id = z.uuid()
const patch = z
  .strictObject({
    title: z.string().trim().max(240),
    person: z.string().trim().max(100),
    script_link: z
      .url({ protocol: /^https?$/ })
      .max(2048)
      .nullable(),
    finish_by: date.nullable(),
    is_done: z.boolean(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0)

export const create = z.strictObject({ title })
export const mutation = z.strictObject({
  requestId: id,
  change: z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('rename'), title }),
    z.strictObject({ type: z.literal('week'), date, note: z.string().trim().max(160) }),
    z.strictObject({
      type: z.literal('add'),
      date,
      id,
      title: z.string().trim().min(1).max(240),
      extra: z.boolean(),
    }),
    z.strictObject({ type: z.literal('edit'), id, patch }),
    z.strictObject({ type: z.literal('remove'), id }),
    z.strictObject({
      type: z.literal('move'),
      ids: z.array(id).min(1).max(2000),
      from: date.nullable(),
      to: date.nullable(),
      join: z.boolean(),
    }),
  ]),
})

export type Change = z.infer<typeof mutation>['change']
