import { defineElement, panel } from '../../kit/element'
import { segmented, step, whenCondition } from '../../kit/controls'
import { connectKey } from './connect'
import {
  entranceField,
  eyebrowRuleField,
  headingFields,
  paddingFields,
  subheadsField,
  surfaceField,
  textAlignField,
} from '../../kit/groups'

/*
 * B61 FORM: puts one of the school's forms (Forms > Forms) on a page, in the
 * B61 design. New in the Payload build; the Breakdance sites used Fluent Forms.
 * The form itself (questions, emails, thank-you) is edited in Forms.
 * Or one of the school's Banner Connect forms, edited there, whose families
 * land in its enrollment pipeline.
 */
export const B61Form = defineElement({
  slug: 'b61Form',
  name: 'Form',
  plural: 'Forms',
  content: [
    segmented('source', 'Form from', [['website', 'This website'], ['connect', 'Banner Connect']], { default: 'website' }),
    panel('Form', [
      {
        name: 'form',
        label: 'Form',
        type: 'relationship',
        relationTo: 'forms',
        required: true,
        admin: {
          condition: whenCondition({ field: 'source', in: ['website', null] }),
          description: 'Questions, emails and the thank-you message are edited in Forms.',
        },
      },
      {
        name: 'connectForm',
        label: 'Form link',
        type: 'text',
        required: true,
        validate: (v: unknown) => connectKey(v) !== null || 'Paste the form\u2019s link from Banner Connect.',
        admin: {
          condition: whenCondition({ field: 'source', in: ['connect'] }),
          description: 'In Banner Connect, open Settings > Website Forms and copy the form\u2019s link. Families who send it land in your pipeline.',
        },
      },
    ]),
    panel('Heading', headingFields({ levels: ['h2', 'h3', 'h4'], after: [subheadsField()] })),
  ],
  design: {
    layout: [textAlignField()],
    size: [step('widthStep', 'Width', { low: 'Narrow', high: 'Wide' }), paddingFields()],
    part: {
      label: 'Fields',
      fields: [
        segmented(
          'card',
          'Form panel',
          [
            ['none', 'None'],
            ['card', 'White card'],
          ],
          {
            default: 'none',
            description: 'On a Dark or Accent surface the form always sits on a white card.',
          },
        ),
      ],
    },
    color: [surfaceField()],
    accents: [eyebrowRuleField(), entranceField()],
  },
})
