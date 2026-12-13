import { getCurrentDb } from "@/lib/contentServer";
import Typing from "@/components/Typing";
import ContactForm from "@/components/ContactForm";
import ProjectFilter from "@/components/ProjectFilter";

// v8: homepage must reflect admin theme/content changes immediately.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Home() {
  // v9: read Supabase-persisted content so admin additions show here.
  const db = await getCurrentDb();
  const p = db.profile;
  const visible = <T extends { visible?: boolean }>(arr: T[]) => arr.filter((x) => x.visible !== false);
  const services = visible(db.services).sort((a, b) => a.sortOrder - b.sortOrder);
  const skills = visible(db.skills).sort((a, b) => a.sortOrder - b.sortOrder);
  const exps = visible(db.experiences).sort((a, b) => a.sortOrder - b.sortOrder);
  const edus = visible(db.education).sort((a, b) => a.sortOrder - b.sortOrder);
  const projects = db.projects.filter((x) => x.published).sort((a, b) => a.sortOrder - b.sortOrder);
  const certs = visible(db.certifications).sort((a, b) => a.sortOrder - b.sortOrder);
  const tests = visible(db.testimonials).sort((a, b) => a.sortOrder - b.sortOrder);
  const socials = visible(db.socialLinks).sort((a, b) => a.sortOrder - b.sortOrder);
  const nav = visible(db.navItems).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="relative min-h-screen">
      <header className="fixed top-0 left-0 right-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center gap-3 min-w-0 shrink-0">
            {p.photo && <img src={p.photo} alt={p.name} className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover object-top ring-2 ring-primary/40 border border-white/20 shadow-md shrink-0" />}
            <span className="font-bold text-lg sm:text-xl leading-none text-white truncate">{p.name}</span>
          </a>
          <nav className="hidden md:flex gap-6 text-sm text-gray-300">
            {nav.map((n) => <a key={n.id} href={n.href} className="hover:text-accent">{n.label}</a>)}
          </nav>
          <a href="#contact" className="hidden md:inline-block px-5 py-2.5 rounded-full bg-gradient-to-r from-primary to-secondary text-white text-sm font-semibold">Let&apos;s Talk</a>
          <a href="#contact" className="md:hidden text-white text-sm">Menu ↓</a>
        </div>
      </header>

      <main className="pt-20">
        <section id="home" className="min-h-[calc(100vh-80px)] flex items-center px-4 py-12">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center w-full">
            <div className="lg:col-span-7 text-center lg:text-left">
              {p.available && <p className="inline-block px-4 py-2 rounded-full glass text-xs text-accent font-mono uppercase">● {db.hero.badge}</p>}
              <h1 className="text-4xl sm:text-6xl font-extrabold text-white leading-tight mt-6">Hello, I&apos;m<br /><span className="text-gradient">{p.name}</span></h1>
              <div className="text-xl font-mono text-gray-300 h-10 mt-4"><span className="text-accent">&gt; </span><Typing lines={db.hero.typedLines} /></div>
              <p className="text-lg text-gray-400 max-w-2xl mt-4">{db.hero.tagline} {p.title}</p>
              <div className="flex flex-wrap justify-center lg:justify-start gap-4 pt-6">
                <a href={p.resumeUrl} target="_blank" rel="noreferrer" className="px-8 py-4 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold">Download Resume</a>
                <a href="#contact" className="px-8 py-4 rounded-xl glass text-white font-semibold">Hire Me</a>
              </div>
              <div className="flex justify-center lg:justify-start gap-5 pt-6 text-gray-400">
                {socials.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="hover:text-accent">{s.platform}</a>)}
              </div>
            </div>
            <div className="lg:col-span-5 flex w-full items-center justify-center">
              {p.photo && (
                <div className="relative mx-auto w-full max-w-[420px]">
                  <div aria-hidden className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/30 via-secondary/20 to-accent/30 blur-2xl" />
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl bg-white p-3 shadow-2xl">
                    <img src={p.photo} alt={p.name} className="block h-full w-full rounded-[1.25rem] bg-white object-contain object-center" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="about" className="py-24 px-4"><div className="max-w-7xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ 01. ABOUT ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">About Me</h3>
          <div className="glass rounded-3xl p-8 mt-10"><p className="text-lg text-gray-300 leading-relaxed">{db.about.text}</p>
            {p.objective && <p className="text-gray-400 mt-4"><strong className="text-white">Career objective:</strong> {p.objective}</p>}
            <h4 className="text-sm font-mono text-accent uppercase mt-8 mb-4">Core Technical Focus Areas:</h4>
            <div className="flex flex-wrap gap-2">{db.about.focusAreas.map((f) => <span key={f} className="px-3 py-1.5 rounded-lg text-xs glass text-gray-300">{f}</span>)}</div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8 text-center">
            {db.about.stats.map((s) => <div key={s.id} className="glass rounded-2xl p-6"><p className="text-4xl font-extrabold text-gradient">{s.value}{s.suffix}</p><p className="text-sm text-gray-400 mt-2">{s.label}</p></div>)}
          </div>
        </div></section>

        <section id="services" className="py-24 px-4"><div className="max-w-7xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ 02. SOLUTIONS ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">Professional Services</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
            {services.map((s) => <div key={s.id} className="glass rounded-3xl p-8"><h4 className="text-xl font-bold text-white mb-3">{s.title}</h4><p className="text-sm text-gray-400 leading-relaxed">{s.description}</p></div>)}
          </div>
          {services.length === 0 && <p className="text-center text-gray-400 mt-8">No services added yet.</p>}
        </div></section>

        <section id="skills" className="py-24 px-4"><div className="max-w-7xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ 03. SKILLS ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">Technical Expertise</h3>
          <div className="grid md:grid-cols-2 gap-6 mt-10">
            {skills.map((s) => <div key={s.id} className="glass rounded-2xl p-5"><div className="flex justify-between text-sm text-white font-semibold"><span>{s.name}</span><span>{s.percentage}%</span></div><div className="h-2 bg-white/10 rounded-full mt-3"><div className="h-2 rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${s.percentage}%` }} /></div><p className="text-xs text-gray-500 mt-2">{s.category}</p></div>)}
          </div>
        </div></section>

        <section id="experience" className="py-24 px-4"><div className="max-w-5xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ 04. CAREER ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">Education &amp; Experience Timeline</h3>
          <div className="space-y-6 mt-10">
            {exps.map((e) => <div key={e.id} className="glass rounded-2xl p-6"><h4 className="text-lg font-bold text-white">{e.jobTitle} {e.isCurrent && <span className="text-xs text-accent">• Current</span>}</h4><p className="text-sm text-primary">{e.company}</p><p className="text-sm text-gray-400 mt-2">{e.description}</p></div>)}
            {edus.map((e) => <div key={e.id} className="glass rounded-2xl p-6"><h4 className="text-lg font-bold text-white">{e.degree} — {e.subject}</h4><p className="text-sm text-primary">{e.institution}{e.passingYear ? ` • ${e.passingYear}` : ""}</p><p className="text-sm text-gray-400 mt-2">{e.description}</p></div>)}
          </div>
        </div></section>

        <section id="projects" className="py-24 px-4"><div className="max-w-7xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ 05. PORTFOLIO ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">Featured Projects</h3>
          <div className="mt-10"><ProjectFilter projects={projects} /></div>
        </div></section>

        <section id="certifications" className="py-24 px-4"><div className="max-w-7xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ CERTIFICATIONS ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">Certifications</h3>
          {certs.length === 0 ? <p className="text-center text-gray-400 mt-8">No certifications added yet.</p> : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">{certs.map((c) => <div key={c.id} className="glass rounded-3xl p-6"><h4 className="font-bold text-white">{c.name}</h4><p className="text-sm text-gray-400">{c.organization} • {c.issueDate}</p>{c.verifyUrl && <a href={c.verifyUrl} target="_blank" rel="noreferrer" className="text-accent text-sm">Verify →</a>}</div>)}</div>)}
        </div></section>

        <section className="py-16 px-4"><div className="max-w-7xl mx-auto">
          <h3 className="text-3xl font-extrabold text-white text-center">Why Hire Me?</h3>
          <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-6 mt-8">{db.whyHire.map((w) => <div key={w.id} className="glass rounded-2xl p-6 text-center"><h4 className="font-bold text-white mb-2">{w.title}</h4><p className="text-xs text-gray-400">{w.description}</p></div>)}</div>
        </div></section>

        <section id="testimonials" className="py-24 px-4"><div className="max-w-5xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ 07. REVIEWS ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">Client &amp; Peer Feedback</h3>
          <div className="grid md:grid-cols-2 gap-6 mt-10">{tests.map((t) => <div key={t.id} className="glass rounded-3xl p-8 text-center"><p className="text-lg text-gray-300 italic">&quot;{t.review}&quot;</p><p className="text-yellow-400 mt-4">{"★".repeat(t.rating)}</p><h4 className="font-bold text-white mt-2">{t.name}</h4><p className="text-xs text-accent">{t.designation}</p></div>)}</div>
        </div></section>

        <section id="contact" className="py-24 px-4"><div className="max-w-7xl mx-auto">
          <h2 className="text-xs font-mono text-accent uppercase text-center">[ 08. CONTACT ]</h2>
          <h3 className="text-3xl sm:text-5xl font-extrabold text-white text-center mt-2">Send Me A Message</h3>
          <div className="grid lg:grid-cols-12 gap-8 mt-10">
            <div className="lg:col-span-7 glass rounded-3xl p-8"><ContactForm /></div>
            <div className="lg:col-span-5 space-y-6">
              <div className="glass rounded-3xl p-6 space-y-4">
                <p className="text-white"><strong>Location:</strong> {p.location}</p>
                <p className="text-white"><strong>Email:</strong> <a href={`mailto:${p.email}`} className="text-accent">{p.email}</a></p>
                <p className="text-white"><strong>Phone:</strong> <a href={`tel:${p.phone}`} className="text-accent">{p.phone}</a></p>
              </div>
              {db.settings.mapEmbed && <div className="glass rounded-3xl overflow-hidden h-64"><iframe title="Map" src={db.settings.mapEmbed} className="w-full h-full" loading="lazy" /></div>}
            </div>
          </div>
        </div></section>
      </main>

      <footer className="glass border-t border-white/10 py-12 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <span className="text-gray-400 text-sm">{db.settings.footerText}</span>
          <div className="flex gap-6 text-gray-400">{socials.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="hover:text-accent">{s.platform}</a>)}</div>
          <a href="#home" className="text-accent">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
