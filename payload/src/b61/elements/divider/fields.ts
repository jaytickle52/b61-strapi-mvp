import { defineElement, panel } from '../../kit/element'
import { dropdown, segmented, step, type WhenRule } from '../../kit/controls'
import { entranceField, photo } from '../../kit/groups'

const swoop: WhenRule = { field: 'lineStyle', in: ['swoop'] }
const notSwoop: WhenRule = { field: 'lineStyle', in: ['rule', 'ornament', null] }
// The same colours as a band's Surface, plus the page and white, so the swoop meets both bands.
const SWOOP_COLORS: [string, string][] = [
  ['page', 'Page background'],
  ['white', 'White'],
  ['soft', 'Light wash'],
  ['dark', 'Dark'],
  ['accent', 'Accent'],
]

/* B61 DIVIDER, port of Banner 61 Elements' B61 Divider (plugin 1.77.1). */
export const B61Divider = defineElement({
  slug: 'b61Divider',
  name: 'Divider',
  plural: 'Dividers',
  content: [
    panel('Divider', [
      segmented('lineStyle', 'Show', [['rule', 'A line'], ['ornament', 'An ornament image'], ['swoop', 'A swoop']], { default: 'rule' }),
      photo('ornament', 'Ornament image', { when: { field: 'lineStyle', in: ['ornament'] } }),
    ]),
  ],
  design: {
    layout: [
      // A swoop (design fidelity, Dec 2026): a full-width curve from one band's colour into the next.
      segmented('swoopShape', 'Shape', [['gentle', 'Gentle'], ['rolling', 'Rolling']], { default: 'gentle', when: swoop }),
      segmented('swoopHeight', 'Height', [['short', 'Short'], ['medium', 'Medium'], ['tall', 'Tall']], { default: 'medium', when: swoop }),
      segmented('alignment', 'Alignment', [['left', 'Left', 'align-left'], ['center', 'Center', 'align-center'], ['right', 'Right']], { default: 'center', when: notSwoop }),
    ],
    size: [step('widthStep', 'Width', { low: 'Short', high: 'Long', when: notSwoop })],
    part: {
      label: 'Line',
      fields: [
        segmented('weight', 'Weight', [['hairline', 'Hairline'], ['regular', 'Regular'], ['heavy', 'Heavy']], {
          default: 'regular',
          when: [{ field: 'lineStyle', in: ['rule', null] }],
        }),
      ],
    },
    color: [
      dropdown('swoopFrom', 'From (the band above)', SWOOP_COLORS, { default: 'page', when: swoop }),
      dropdown('swoopInto', 'Into (the band below)', [...SWOOP_COLORS, ['footer', 'Footer']], { default: 'white', when: swoop }),
      segmented('lineColor', 'Line color', [['accent', 'Accent'], ['ink', 'Ink'], ['muted', 'Muted']], {
        default: 'accent',
        when: [{ field: 'lineStyle', in: ['rule', null] }],
      }),
    ],
    accents: [entranceField({ when: notSwoop })],
  },
})
