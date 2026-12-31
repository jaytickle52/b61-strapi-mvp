import { defineElement, panel } from '../../kit/element'
import { segmented } from '../../kit/controls'
import { bandHeadFields, buttonsPanel, entranceField, eyebrowRuleField, list, paddingFields, photo, surfaceField } from '../../kit/groups'

/*
 * TIMELINE (Payload-only). Moments in order, each led by a time, an age or a
 * year: a day at school, a child's years here, the school's own history. Two
 * looks: List (a row for each moment) and Photos (the marker large on each photo).
 */
export const B61Timeline = defineElement({
  slug: 'b61Timeline',
  name: 'Timeline',
  plural: 'Timelines',
  mode: { field: 'look', labels: { list: 'List', photos: 'Photos' } },
  content: [
    panel('Heading', bandHeadFields({ intro: true })),
    list('moments', 'Moments', 'Moment', [
      {
        type: 'row',
        fields: [
          { name: 'marker', label: 'Time, age or year', type: 'text', required: true, admin: { width: '35%', placeholder: '8:00' } },
          { name: 'title', label: 'Title', type: 'text', required: true, admin: { width: '65%', placeholder: 'Chapel' } },
        ],
      },
      { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 3 } },
      photo('image', 'Photo'),
    ]),
    buttonsPanel(),
  ],
  design: {
    layout: [segmented('look', 'Look', [['list', 'List'], ['photos', 'Photos']], { default: 'list' })],
    size: [paddingFields()],
    color: [surfaceField()],
    accents: [eyebrowRuleField(), entranceField()],
  },
})
