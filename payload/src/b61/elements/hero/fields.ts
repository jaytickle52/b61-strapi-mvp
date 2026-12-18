import { defineElement, panel } from '../../kit/element'
import { bunnyBackgroundField } from '../../kit/video'
import { splitWords } from './words'
import { emphasizedPhrase, headingText } from '../../kit/heading'
import { dropdown, link, segmented, step, toggle, unit, type WhenRule } from '../../kit/controls'
import type { NumberField } from 'payload'
import {
  buttonsPanel,
  entranceField,
  eyebrowRuleField,
  headingFields,
  list,
  onlyImages,
  onlyVideos,
  paddingFields,
  photo,
  textAlignField,
} from '../../kit/groups'

/*
 * B61 HERO, built on the B61 editing kit (see ../../EDITING-STANDARD.md).
 * Port of Banner 61 Elements' B61 Hero (plugin 1.77.1); stored values match it.
 *
 * Differences from the Breakdance form, on purpose:
 * - Cover / Band is the first choice on Content, because it decides what the
 *   editor supplies (background vs collage).
 * - Column balance sits in Layout (it is arrangement, and Band only).
 * - Heading level defaults to Automatic (H1 first on the page, H2 after).
 */

/**
 * Changing words take turns with the heading's first emphasized words. Older
 * content listed every word, the first of them in the heading as typed; that
 * still works (parts.tsx).
 */
function validateChangingWords(value: unknown, { siblingData }: any): true | string {
  const words = splitWords(value)
  if (!words.length) return true
  if (words.length > 1 && headingText(siblingData?.heading).includes(words[0])) return true
  if (emphasizedPhrase(siblingData?.heading)) return true
  return 'Emphasize the words in the heading that should change (select them, then press Emphasize).'
}

const cover: WhenRule = { field: 'layoutMode', in: ['cover'] }
const band: WhenRule = { field: 'layoutMode', in: ['band'] }
const split: WhenRule = { field: 'layoutMode', in: ['split'] }
const stage: WhenRule = { field: 'layoutMode', in: ['stage'] }
// Split, Big headline, Product stage and Band sit on a coloured surface; Cover on a photo.
const onSurface: WhenRule = { field: 'layoutMode', in: ['band', 'split', 'type', 'stage'] }
const isCover = (s: any) => (s?.layoutMode ?? 'cover') === 'cover'
const coverBg = (t: string) => (_: unknown, s: any) => isCover(s) && (s?.backgroundType ?? 'image') === t

export const B61Hero = defineElement({
  slug: 'b61Hero',
  name: 'Hero',
  plural: 'Heroes',
  open: 'Heading',
  mode: { field: 'layoutMode', labels: { cover: 'Cover', band: 'Band', split: 'Split', type: 'Big headline', stage: 'Product stage' } },

  content: [
    // A dropdown: four two-word choices crowd a row of buttons (EDITING-STANDARD.md section 4).
    dropdown(
      'layoutMode',
      'Hero type',
      [
        ['cover', 'Cover photo'],
        ['band', 'Band with collage'],
        ['split', 'Split screen'],
        ['type', 'Big headline'],
        ['stage', 'Product stage'],
      ],
      { default: 'cover' },
    ),

    panel(
      'Heading',
      [
        // A trail above the eyebrow on inner pages, e.g. Banner Connect / Use Cases / For Enrollment.
        list(
          'breadcrumb',
          'Breadcrumb',
          'Step',
          [
            { name: 'label', type: 'text', required: true },
            link(),
          ],
          {
            maxRows: 5,
            admin: {
              description: "The pages above this one, in order, shown above the eyebrow. The last step is this page and needs no link; a step with no link shows as plain text.",
              initCollapsed: true,
            },
          },
        ),
        ...headingFields({
          after: [
            {
              name: 'changingWords',
              label: 'Changing words',
              type: 'text',
              validate: validateChangingWords,
              admin: {
                placeholder: 'e.g. Learning, Missions, Athletics',
                description: 'Words that take turns with the emphasized words, separated by commas. Works best at the end of the heading.',
              },
            },
            // One subheadline style (Jay, 19 Nov 2026): the body font.
            { name: 'subheadline', label: 'Subheadline', type: 'textarea', admin: { rows: 2 } },
          ],
        }),
      ],
    ),

    buttonsPanel(),

    panel(
      'Background',
      [
        segmented(
          'backgroundType',
          'Type',
          [
            ['image', 'Photo', 'image'],
            ['slideshow', 'Slideshow', 'slideshow'],
            ['video', 'Video', 'video'],
          ],
          { default: 'image', when: cover },
        ),
        // Split screen uses the same photo field: one photo filling its half.
        photo('image', 'Photo', { condition: (d: unknown, s: any) => coverBg('image')(d, s) || s?.layoutMode === 'split' }),
        // Big headline only: a wide picture (a product screenshot, a site) under the words,
        // framed like a window and running into the next band (design fidelity, Nov 2026).
        {
          ...photo('showcase', 'Showcase picture', { when: { field: 'layoutMode', in: ['type'] } }),
          admin: {
            condition: (_: unknown, s: any) => s?.layoutMode === 'type',
            description: 'A wide screenshot or photo under the headline, in a rounded frame that runs into the next band. To set the focal point, click the pencil on the photo, then Edit image.',
          },
        } as any,
        list('slides', 'Slides', 'Slide', [{ name: 'image', type: 'upload', relationTo: 'media', filterOptions: onlyImages, required: true }], {
          minRows: 2,
          admin: { condition: coverBg('slideshow') },
        }),
        {
          type: 'row',
          admin: { condition: coverBg('video') },
          fields: [
            // Old video files from the Photos library: hidden, still played until moved to Bunny (src/video/moveToBunny.ts).
            { name: 'video', label: 'Video file (old)', type: 'upload', relationTo: 'media', filterOptions: onlyVideos, admin: { width: '50%', hidden: true } },
            { name: 'videoWebm', label: 'Backup video (old)', type: 'upload', relationTo: 'media', filterOptions: onlyVideos, admin: { width: '50%', hidden: true } },
          ],
        },
        bunnyBackgroundField((s: any) => coverBg('video')(undefined, s)),
        {
          name: 'poster',
          label: 'Video poster',
          type: 'upload',
          relationTo: 'media',
          filterOptions: onlyImages,
          admin: {
            condition: coverBg('video'),
            description: 'Shows while the video loads, if autoplay is blocked, and when motion is turned off.',
          },
        },
        unit({
          name: 'overlayStrength',
          label: 'Overlay strength',
          type: 'number',
          min: 0,
          max: 100,
          admin: {
            step: 5,
            placeholder: 'Default',
            width: '50%',
            description: 'Below 80%, check the words stay easy to read over the photo.',
            condition: (_: unknown, s: any) => isCover(s),
          },
        } as NumberField, '%'),
      ],
      { when: [cover, split] },
    ),

    // Product stage (design fidelity, Dec 2026): up to three screenshots, each in a
    // browser-window frame, fanned in 3D beside the words. A switcher under them picks one.
    list(
      'screens',
      'Screens',
      'Screen',
      [
        { name: 'image', label: 'Screenshot', type: 'upload', relationTo: 'media', filterOptions: onlyImages, required: true },
        {
          type: 'row',
          fields: [
            {
              name: 'label',
              label: 'Switcher label',
              type: 'text',
              admin: { width: '50%', placeholder: 'e.g. Websites', description: 'Needed when there is more than one screen.' },
            },
            { name: 'title', label: 'Window title', type: 'text', admin: { width: '50%', placeholder: 'e.g. yourschool.org', description: 'Shown in the window bar.' } },
          ],
        },
        { name: 'tag', label: 'Tag', type: 'text', admin: { placeholder: 'e.g. Sample', description: 'Optional: a small label at the right of the window bar.' } },
      ],
      {
        maxRows: 3,
        // A switcher button needs words; a single screen has no switcher.
        validate: (rows: unknown) => {
          const list = Array.isArray(rows) ? rows : []
          if (list.length > 3) return 'Up to 3 screens.'
          if (list.length > 1 && list.some((r: any) => !String(r?.label ?? '').trim())) return 'Give each screen a short Switcher label.'
          return true
        },
        admin: { condition: (_, s) => s?.layoutMode === 'stage', description: '1 to 3 screenshots beside the words. The first shows first.' },
      },
    ),

    list('collage', 'Collage', 'Photo', [{ name: 'image', type: 'upload', relationTo: 'media', filterOptions: onlyImages, required: true }], {
      maxRows: 3,
      admin: { condition: (_, s) => s?.layoutMode === 'band', description: '1 to 3 photos beside the text.' },
    }),
  ],

  design: {
    layout: [
      segmented(
        'height',
        'Height',
        [
          ['short', 'Short'],
          ['medium', 'Medium'],
          ['tall', 'Tall'],
          ['full', 'Full'],
        ],
        { default: 'tall', when: cover },
      ),
      segmented(
        'bandSize',
        'Height',
        [
          ['compact', 'Compact'],
          ['standard', 'Standard'],
        ],
        { default: 'standard', when: onSurface },
      ),
      segmented(
        'splitSide',
        'Photo side',
        [
          ['right', 'Right', 'side-right'],
          ['left', 'Left', 'side-left'],
        ],
        { default: 'right', when: split },
      ),
      {
        type: 'row',
        fields: [
          segmented(
            'verticalPosition',
            'Vertical position',
            [
              ['top', 'Top', 'v-top'],
              ['center', 'Center', 'v-center'],
              ['bottom', 'Bottom', 'v-bottom'],
            ],
            { default: 'bottom', when: cover, iconOnly: true, width: '50%' },
          ),
          { ...textAlignField(), admin: { ...(textAlignField() as any).admin, width: '50%' } },
        ],
      },
      step('columnBalance', 'Column balance', { low: 'More photo', high: 'More text', when: band }),
    ],
    size: [step('subheadlineWidth', 'Subheadline width', { low: 'Narrow', high: 'Wide' }), paddingFields()],
    color: [
      segmented(
        'overlay',
        'Overlay',
        [
          ['gradient', 'Gradient'],
          ['wash', 'Wash'],
        ],
        { default: 'gradient', when: cover },
      ),
      // Overlay + surface resolve to one scheme that carries its own text
      // colours, so no reachable combination fails contrast.
      segmented(
        'surface',
        'Surface',
        [
          ['light', 'White'],
          ['primary', 'Dark'],
          ['secondary', 'Secondary'],
        ],
        { default: 'primary', when: [onSurface, { field: 'overlay', in: ['wash'] }] },
      ),
    ],
    accents: [
      eyebrowRuleField(),
      entranceField(),
      // Off by default, so the stage turns; nothing moves under reduced motion either way.
      {
        ...toggle('stageStill', 'Keep the screens still', { when: stage }),
        admin: {
          ...toggle('stageStill', 'Keep the screens still', { when: stage }).admin,
          description: 'By default the screens take turns every 5 seconds until a visitor picks one, and float gently.',
        },
      },
    ],
  },
})
