import { bodyField } from '../../kit/body'
import { defineElement, panel } from '../../kit/element'
import { dropdown, segmented, step, unit } from '../../kit/controls'
import type { NumberField } from 'payload'
import {
  buttonsPanel,
  dotsField,
  entranceField,
  eyebrowRuleField,
  headingFields,
  paddingFields,
  photo,
  subheadsField,
  surfaceField,
} from '../../kit/groups'

/*
 * B61 CTA BAND, built on the B61 editing kit (see ../../EDITING-STANDARD.md).
 * Port of Banner 61 Elements' B61 CTA Band (plugin 1.77.1); stored values match it.
 *
 * A call-to-action band: heading, a short content stack, buttons, and an
 * optional background photo. Copy never sits on a bare photo: with a photo and
 * no text panel, Surface None or Accent renders Dark, and the shade never
 * drops below 70% (75% on Light wash), as in the plugin.
 *
 * Differences from the Breakdance form, on purpose:
 * - Heading level defaults to Automatic.
 * - Quote rows have no photo field (the CTA band never showed one).
 * - Focal point comes from the photo itself (set once in Media).
 */

export const B61Cta = defineElement({
  slug: 'b61Cta',
  name: 'CTA Band',
  plural: 'CTA Bands',
  mode: { field: 'surface', labels: { none: 'No surface', soft: 'Light wash', dark: 'Dark', accent: 'Accent' } },

  content: [
    panel('Heading', headingFields({ levels: ['h2', 'h3', 'h4'], after: [subheadsField()] })),
    bodyField({ quotePhoto: false }),
    buttonsPanel(),
    panel('Background', [
      photo('image', 'Photo'),
      unit({
        name: 'overlayStrength',
        label: 'Overlay strength',
        type: 'number',
        min: 0,
        max: 100,
        admin: {
          step: 5,
          placeholder: '70',
          condition: (_, s) => Boolean(s?.image),
          description: 'Without a text panel, check the words stay easy to read over the photo (70% is a safe start).',
        },
      } as NumberField, '%'),
    ]),
  ],

  design: {
    layout: [
      segmented(
        'textAlign',
        'Text alignment',
        [
          ['left', 'Left', 'align-left'],
          ['center', 'Center', 'align-center'],
        ],
        { default: 'center', iconOnly: true },
      ),
      // Buttons to the right of the words on wide screens (design fidelity, Nov 2026).
      segmented(
        'buttonsSide',
        'Buttons',
        [
          ['below', 'Below the words'],
          ['beside', 'Beside the words'],
        ],
        { default: 'below', when: { field: 'textAlign', in: ['left'] }, description: 'Side by side on wide bands; works best with Width set towards Wide.' },
      ),
    ],
    // Block position sits by Width, which it depends on (audit 1.78.0).
    size: [
      step('widthStep', 'Width', { low: 'Narrow', high: 'Wide' }),
      segmented(
        'position',
        'Block position',
        [
          ['left', 'Left'],
          ['center', 'Center'],
        ],
        { default: 'center' },
      ),
      paddingFields(),
    ],
    color: [
      surfaceField({ standalone: 'soft' }),
      dropdown(
        'textPanel',
        'Text panel',
        [
          ['none', 'None'],
          ['plain', 'White card'],
          ['soft', 'Light wash'],
          ['dark', 'Dark'],
          ['accent', 'Accent'],
        ],
        { default: 'none' },
      ),
    ],
    accents: [eyebrowRuleField(), entranceField(), dotsField({ when: { field: 'image', in: [null] } })],
  },
})
