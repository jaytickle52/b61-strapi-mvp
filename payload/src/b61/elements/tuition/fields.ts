import type { Field } from 'payload'
import { defineElement, panel } from '../../kit/element'
import { toggle, unit } from '../../kit/controls'
import { bandHeadFields, buttonsPanel, entranceField, eyebrowRuleField, list, paddingFields, surfaceField } from '../../kit/groups'

/*
 * TUITION TABLE (Payload-only). A school types its prices once, as numbers;
 * the page works out the monthly payment, brother and sister savings, and an
 * estimate for one family. Amounts are numbers, not text, so nobody has to
 * keep a second column in step by hand.
 */
const amount = (name: string, label: string, o: { required?: boolean; width?: string; description?: string } = {}): Field =>
  unit({ name, label, type: 'number', min: 0, required: o.required, admin: { width: o.width, description: o.description } } as Field, '$')
const percent = (name: string, label: string): Field =>
  unit({ name, label, type: 'number', min: 0, max: 100, admin: { width: '50%' } } as Field, '%')

export const B61Tuition = defineElement({
  slug: 'b61Tuition',
  name: 'Tuition Table',
  plural: 'Tuition Tables',
  content: [
    panel('Heading', bandHeadFields({ intro: true })),
    list('grades', 'Grades', 'Grade', [
      {
        type: 'row',
        fields: [
          { name: 'name', label: 'Grade', type: 'text', required: true, admin: { width: '60%', placeholder: 'Grades 1–5' } },
          amount('amount', 'Tuition for the year', { required: true, width: '40%' }),
        ],
      },
      { name: 'detail', label: 'Note', type: 'text', admin: { placeholder: 'Full day, five days a week' } },
    ]),
    panel('Payments and savings', [
      { name: 'payments', label: 'Monthly payments in a year', type: 'number', min: 1, max: 12, admin: { description: 'Empty: no monthly column.' } },
      {
        type: 'row',
        fields: [percent('secondChild', 'Off the second child'), percent('thirdChild', 'Off the third child and each one after')],
      },
      { ...toggle('estimator', 'Let families estimate their total'), defaultValue: true } as Field,
    ]),
    list('fees', 'Other costs', 'Cost', [
      {
        type: 'row',
        fields: [
          { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '60%', placeholder: 'Application fee' } },
          amount('amount', 'Amount', { width: '40%', description: '0 shows as "Included".' }),
        ],
      },
      { name: 'detail', label: 'Note', type: 'text', admin: { placeholder: 'Once, for each new student' } },
    ]),
    buttonsPanel(),
  ],
  design: {
    size: [paddingFields()],
    color: [surfaceField()],
    accents: [eyebrowRuleField(), entranceField()],
  },
})
