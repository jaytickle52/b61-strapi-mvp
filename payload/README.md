# Payload version (school website + editor in one app)

The same fictional school sites as the Strapi build (`../cms` + `../web`), built on
Payload CMS 3 so school staff can compare the two editors side by side.

**What's different from the Strapi build**

- **One app, many schools.** The editor (`/admin`) and every school's public website
  run in one Next.js app (Payload's multi-tenant plugin). Each page, event, news post,
  program, staff member, photo and School settings record belongs to one school.
  - Visitors get the school whose **Domains** (Schools list) match the address they used.
    On the shared demo address, `/next/school/<slug>` picks a school.
  - Banner 61 admins see every school (School picker at the top of the admin menu);
    school editors only see the schools listed on their account.
  - The first account created on a new database is an admin.
- **Live preview beside the form, free.** Open any page, event or news post and click
  the eye icon. Edits autosave as drafts and show on the right within a second or two.
  Phone, tablet and desktop sizes are in the toolbar.
- Scheduled publishing is on (Publish changes ▸ Schedule publish).
- Every saved version is kept and can be compared or restored (Versions tab).

**Same as the Strapi build**

- Content model: pages built from sections (hero, text and image, card grid, stats
  band, call to action, text), events, news, programs, staff, school settings.
- Parents-only events and news never appear on the public site or public API; the
  family calendar at `/parents/calendar` shows them after that school's parent
  password (School settings > Parents). `/parents` holds the school's Parent
  resources: tuition payments, handbooks, the lunch menu and other downloads.
- One `SCHOOL_SECRET` for the app; every other secret is derived from it.

## B61 elements

`src/b61/` holds ports of Banner 61 Elements (the Breakdance plugin). The first is the
**B61 Hero** (from plugin 1.77.1): same controls, same Content / Design tabs, same
markup and class names, and the plugin's own stylesheets copied in unchanged
(`src/b61/styles`, `src/b61/elements/hero/hero.css`).

- `fields.ts` defines the controls; `Hero.tsx` is `html.twig`; `hero-instance.css`
  replaces `css.twig`; `HeroBehavior.tsx` is `behavior.js`; `reveal/` is `reveal.js`,
  re-run after each page change.
- The school's B61 palette and fonts come from School settings > Look.
- School staff see both the Content and Design tabs.

Every element is built with the **B61 editing kit** (`src/b61/kit/`) and follows
`src/b61/EDITING-STANDARD.md`: `defineElement()` gives the Content / Design tabs,
the Design panels in a fixed order with value summaries in their headers, and the
section label; the shared controls (segmented buttons, step sliders, compact links)
and field groups (heading, buttons, photo, padding, eyebrow rule, entrance) keep
every element's form the same.

All 20 plugin elements are ported: Hero, Split, Prose, Card Grid, Stats Band, Gallery,
Testimonial, Accordion, Tabs (+ Tab), Pillars, Carousel (+ Slide), Section (+ Sidebar),
Rail, CTA Band, Framed Image, Button Bar and Divider. The containers (Tabs, Carousel,
Section) hold other elements as nested blocks; the set they accept is `src/b61/inner.ts`
(no container inside a container). `/elements` is the Element library page, showing
every element; it is rebuilt on start when `LIBRARY_VERSION` in `src/b61/library.ts` changes.

The site header and footer (`src/b61/chrome/`) are edited in School settings > Header
and Footer. Menu items are a link, a dropdown or a mega menu; phones get a slide-in menu.

## Run locally

```bash
cp .env.example .env   # set DATABASE_URL and SCHOOL_SECRET
npm install
npm run dev            # http://localhost:3000 (site) and /admin (editor)
```

With `SEED_DEMO=true`, an empty database gets demo content on first start
(`SEED_SCHOOL=cedar-ridge` or `harbor-oaks`). Existing content is never touched.

## Changing the content model

Create migrations with `npm run migrate:create <name>`: it turns on the Blob storage
adapter (which adds a column to Media) so the schema matches production on Vercel.


Fields are defined in code (`src/collections`, `src/blocks.ts`, `src/globals`). After a
change, run `npm run payload migrate:create <name>` and commit the migration. Each
school's site applies new migrations automatically when it starts, so one push
updates every school.

## Deploy on Railway

1. New service from this repo, root directory `/payload`.
2. Add Postgres. Variables on the service:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `SCHOOL_SECRET` = `${{secret(64)}}`
   - `SEED_DEMO=true` (creates the demo schools in `SEED_SCHOOLS`, default
     `cedar-ridge,harbor-oaks`), `SCHOOL_TIMEZONE=America/New_York`
   - `DEFAULT_SCHOOL` (optional): the school shown on an address no school claims
   - `MEDIA_DIR=/data/media`
3. Add a volume mounted at `/data` (keeps uploaded photos across deploys).
4. Start command: `npm start` (default). Healthcheck path: `/`.
5. Generate a domain, open `/admin` and create the first admin account.
6. To add a school: Schools > Create, give it its domains, then point the domains at
   this service.
