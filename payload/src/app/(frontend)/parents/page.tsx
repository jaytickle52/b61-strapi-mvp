import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { currentSchool, formatDate, getParentFeed, getParentPassword, shownParentPassword, eventWhen } from "@/lib/data";

export const metadata = { title: "Parent feed", robots: { index: false } };

const COOKIE = "parent_access";
// Stand-in for real parent logins: one shared password per school, set in
// School settings > Parents. The cookie is tied to the school and its password.
const accessKey = async () => {
  const [school, password] = await Promise.all([currentSchool(), getParentPassword()]);
  return createHash("sha256").update(`b61:${school?.id ?? ""}:${password ?? ""}`).digest("hex");
};

async function signIn(formData: FormData) {
  "use server";
  const password = await getParentPassword();
  if (password && formData.get("password") === password) {
    (await cookies()).set(COOKIE, await accessKey(), { httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 30, path: "/" });
    redirect("/parents");
  }
  redirect("/parents?error=1");
}

async function signOut() {
  "use server";
  (await cookies()).delete(COOKIE);
  redirect("/parents");
}

function Badge({ audience }: { audience: string }) {
  return audience === "parents" ? (
    <span className="rounded-full bg-accent/25 px-2.5 py-0.5 text-xs font-semibold text-ink">Parents only</span>
  ) : (
    <span className="rounded-full bg-paper-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Public</span>
  );
}

export default async function ParentsPage({ searchParams }: PageProps<"/parents">) {
  const signedIn = Boolean(await getParentPassword()) && (await cookies()).get(COOKIE)?.value === (await accessKey());
  const { error } = await searchParams;
  const demoPassword = signedIn ? null : await shownParentPassword();

  if (!signedIn) {
    return (
      <>
        <PageHeader eyebrow="Families" title="Parent feed" intro="Events and updates for current families. Enter the parent password from the school office." />
        <section className="b61-wrap b61-wrap--band">
          <form action={signIn} className="b61-feedcard max-w-md space-y-4">
            {demoPassword && (
              <p className="b61-demo-hint">
                This is a demo. To see what parents see, use the password <strong>{demoPassword}</strong>.
              </p>
            )}
            <label className="block text-sm font-semibold" htmlFor="password">Parent password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password"
              className="b61-search__input w-full" />
            {error && <p role="alert" className="text-sm text-red-700">That password didn't work. Please try again.</p>}
            <button type="submit" className="b61-btn b61-btn--primary b61-btn--block">See the parent feed</button>
          </form>
        </section>
      </>
    );
  }

  const { events, news } = await getParentFeed();

  return (
    <>
      <PageHeader eyebrow="Families" title="Parent feed" intro="Everything for current families, in one place. Parents-only items never appear on the public website." />
      <div className="b61-wrap b61-wrap--band grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="feed-events">
          <h2 id="feed-events" className="mb-5 text-2xl">Coming up</h2>
          <ul className="space-y-4">
            {events.map((e) => (
              <li key={e.id} className="b61-feedcard">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-brand">{eventWhen(e)}</span>
                  <Badge audience={e.audience} />
                </div>
                <p className="font-heading text-lg">{e.title}</p>
                {e.location && <p className="soft text-sm">{e.location}</p>}
                {e.summary && <p className="mt-2 text-[0.95rem]">{e.summary}</p>}
              </li>
            ))}
            {events.length === 0 && <p className="soft">Nothing on the calendar yet.</p>}
          </ul>
        </section>
        <section aria-labelledby="feed-news">
          <h2 id="feed-news" className="mb-5 text-2xl">Updates</h2>
          <ul className="space-y-4">
            {news.map((n) => (
              <li key={n.id} className="b61-feedcard">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-brand">{formatDate(n.date)}</span>
                  <Badge audience={n.audience} />
                </div>
                <p className="font-heading text-lg">{n.title}</p>
                {n.summary && <p className="mt-2 text-[0.95rem]">{n.summary}</p>}
              </li>
            ))}
            {news.length === 0 && <p className="soft">No updates yet.</p>}
          </ul>
        </section>
      </div>
      <form action={signOut} className="b61-wrap pb-14">
        <button type="submit" className="text-sm underline">Sign out</button>
      </form>
    </>
  );
}
