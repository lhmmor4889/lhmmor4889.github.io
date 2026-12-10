import { ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../content/profile';
import { GENRE_META } from '../lib/markdown';
import { padNo, type ProjectEntry } from '../lib/projects';

interface AboutBodyProps {
  projects: ProjectEntry[];
  onNavigate: (id: string) => void;
}

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h3 id={id} className="font-mono-meta text-[12px] tracking-[0.12em] text-[var(--muted)]">
      {children}
    </h3>
  );
}

/** 00 · COVER 드로어: 소개 · 핵심 직무 역량 · 경력 · 자격 · 연락처 */
export function AboutBody({ projects, onNavigate }: AboutBodyProps) {
  const byId = new Map(projects.map((p) => [p.id, p]));

  return (
    <>
      {/* 표지 카드와 같은 차콜 톤의 머리 블록 */}
      <div className="rounded-[22px] bg-[#18191C] px-7 pb-8 pt-7 text-[#F3F1EC] sm:px-10 sm:pb-10 sm:pt-9">
        <p className="font-mono-meta flex items-center justify-between text-[11px] tracking-[0.08em] text-[#F3F1EC]/55 sm:text-[12px]">
          <span>00 · COVER</span>
          <span>PORTFOLIO · 2026</span>
        </p>
        <p className="mt-4 whitespace-nowrap text-[52px] font-extrabold leading-[0.92] tracking-[-0.055em] sm:text-[76px]">
          LEE <span className="font-light text-[#F3F1EC]/55">/</span> HM.
        </p>
        <div className="my-6 border-t border-[#F3F1EC]/15 sm:my-7" />
        <h2
          id="drawer-title"
          className="text-[22px] font-bold leading-[1.4] tracking-[-0.03em] sm:text-[28px]"
        >
          {PROFILE.slogan}
        </h2>
        <p className="font-mono-meta mt-4 text-[12px] text-[#F3F1EC]/55 sm:text-[13px]">
          {PROFILE.name} · Life Science × Health Data
        </p>
      </div>

      <section className="mt-10" aria-label="소개">
        {PROFILE.intro.map((paragraph) => (
          <p key={paragraph} className="mb-4 text-[16px] leading-[1.85] text-[var(--ink-soft)] sm:text-[17.5px]">
            {paragraph}
          </p>
        ))}
      </section>

      <section className="mt-12" aria-labelledby="about-competency">
        <SectionTitle id="about-competency">CORE COMPETENCIES</SectionTitle>
        <ul className="mt-4 flex flex-col gap-3">
          {PROFILE.competencies.map((c) => {
            const g = GENRE_META[c.genre];
            const related = c.projectIds
              .map((id) => byId.get(id))
              .filter((p): p is ProjectEntry => p !== undefined);
            return (
              <li
                key={c.title}
                className="rounded-2xl border border-[var(--line)] px-6 py-5 sm:px-7 sm:py-6"
                style={{ borderLeft: `4px solid ${g.ink}` }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[19px] font-bold tracking-[-0.025em] text-[var(--ink)] sm:text-[21px]">
                    <span style={{ color: g.ink }}>{g.index}</span> {c.title}
                  </p>
                  <p className="text-[13px]" style={{ color: g.ink }}>
                    {g.label}
                  </p>
                </div>
                <ul className="mt-3 flex flex-col gap-1.5">
                  {c.points.map((point) => (
                    <li
                      key={point}
                      className="flex gap-2.5 text-[15px] leading-[1.7] text-[var(--ink-soft)] sm:text-[16px]"
                    >
                      <span className="mt-[0.7em] h-1 w-1 shrink-0 rounded-full" style={{ background: g.ink }} />
                      {point}
                    </li>
                  ))}
                </ul>
                {related.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {related.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onNavigate(p.id)}
                        className="group inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--cobalt)]/40 hover:bg-[#F5F7FF] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt)]"
                      >
                        <span className="font-mono-meta text-[11px] text-[var(--muted)]">No.{padNo(p.no)}</span>
                        <span className="truncate">{p.post.title}</span>
                        <ArrowUpRight size={13} className="shrink-0 group-hover:text-[var(--cobalt)]" />
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="about-experience">
        <SectionTitle id="about-experience">EXPERIENCE</SectionTitle>
        <ul className="mt-4 border-t border-[var(--line)]">
          {PROFILE.experience.map((x) => (
            <li
              key={x.org}
              className="grid gap-1 border-b border-[var(--line)] py-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6"
            >
              <div>
                <p className="text-[16px] font-bold text-[var(--ink)] sm:text-[17px]">{x.org}</p>
                <p className="font-mono-meta mt-0.5 text-[12px] text-[var(--muted)]">{x.period}</p>
              </div>
              <p className="text-[15px] leading-[1.7] text-[var(--ink-soft)] sm:text-[16px]">{x.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="about-credential">
        <SectionTitle id="about-credential">CREDENTIALS</SectionTitle>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {PROFILE.credentials.map((c) => (
            <li key={c.name} className="rounded-2xl bg-[#F4F4F0] px-5 py-4">
              <p className="text-[16px] font-bold text-[var(--ink)] sm:text-[17px]">{c.name}</p>
              <p className="mt-1 text-[13.5px] leading-[1.55] text-[var(--muted)]">{c.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="about-contact">
        <SectionTitle id="about-contact">CONTACT</SectionTitle>
        <ul className="mt-4 flex flex-col gap-2.5">
          {PROFILE.contacts.map((c) => (
            <li key={c.label}>
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 rounded-xl border border-[var(--line)] px-5 py-4 transition-colors hover:border-[var(--cobalt)]/40 hover:bg-[#F5F7FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt)]"
              >
                <span className="font-mono-meta w-20 shrink-0 text-[12px] text-[var(--muted)]">{c.label}</span>
                <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-[var(--ink)] sm:text-[16px]">
                  {c.value}
                </span>
                <ArrowUpRight
                  size={18}
                  className="shrink-0 text-[var(--muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--cobalt)]"
                />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
