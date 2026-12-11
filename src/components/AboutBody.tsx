import { ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../content/profile';
import { COVER_THEME, currentYear, padNo, type FolderEntry } from '../lib/projects';

interface AboutBodyProps {
  folders: FolderEntry[];
  onNavigate: (id: string) => void;
}

function SectionTitle({ id, no, children }: { id: string; no: string; children: string }) {
  return (
    <h3 id={id} className="font-mono-meta flex items-center gap-[0.7em] text-[0.66em] tracking-[0.12em] text-[var(--muted)]">
      <span className="text-[var(--teal)]">{no}</span>
      {children}
    </h3>
  );
}

function Pending({ children }: { children: string }) {
  return (
    <p className="rounded-[0.8em] border border-dashed border-[var(--line-strong)] px-[1.1em] py-[0.85em] text-[0.86em] text-[var(--muted)]">
      {children}
    </p>
  );
}

/**
 * ABOUT & CONTACT 서랍 (표지 폴더 · 우측 상단 버튼 공통):
 * 소개 · 학력·자격·교육 · Wet-lab × Dry-lab 기술 스택 · SPEC 기반 AI 협업 워크플로우 · 수상 이력 · 이력서·이메일·GitHub.
 * 크기는 모두 em — 패널 기준 글자 크기(.drawer-type)에 비례한다.
 */
export function AboutBody({ folders, onNavigate }: AboutBodyProps) {
  const byId = new Map(folders.map((f) => [f.id, f]));

  return (
    <>
      {/* 표지 폴더와 같은 매트 블랙 머리 블록 */}
      <div
        className="rounded-[1.2em] px-[1.4em] pb-[1.7em] pt-[1.4em] sm:px-[2.1em] sm:pb-[2.1em] sm:pt-[1.8em]"
        style={{ background: COVER_THEME.bg, color: COVER_THEME.fg }}
      >
        <p className="font-mono-meta flex items-center justify-between text-[0.62em] tracking-[0.08em]" style={{ color: COVER_THEME.muted }}>
          <span>00 · ABOUT &amp; CONTACT</span>
          <span>PORTFOLIO · {currentYear()}</span>
        </p>
        <p className="mt-[0.3em] whitespace-nowrap text-[2.9em] font-extrabold leading-[0.92] tracking-[-0.055em] sm:text-[4.1em]">
          LEE{' '}
          <span className="font-light" style={{ color: COVER_THEME.muted }}>
            /
          </span>{' '}
          HM.
        </p>
        <div className="my-[1.3em] border-t" style={{ borderColor: COVER_THEME.line }} />
        <h2 id="drawer-title" className="text-[1.32em] font-semibold leading-[1.42] tracking-[-0.03em] sm:text-[1.6em]">
          {PROFILE.slogan}
        </h2>
        <p className="mt-[1em] text-[0.72em] font-medium" style={{ color: COVER_THEME.muted }}>
          {PROFILE.name} · Life Science × Health Data
        </p>
      </div>

      <section className="mt-[2.2em]" aria-label="소개">
        {PROFILE.intro.map((paragraph) => (
          <p key={paragraph} className="mb-[0.9em] text-[1.04em] leading-[1.85] text-[var(--ink-soft)]">
            {paragraph}
          </p>
        ))}
      </section>

      <section className="mt-[2.4em]" aria-labelledby="about-credential">
        <SectionTitle id="about-credential" no="01">
          EDUCATION · CREDENTIALS · 학력·자격·교육
        </SectionTitle>
        <ul className="mt-[0.9em] flex flex-col gap-[0.55em]">
          {PROFILE.education.map((e) => (
            <li
              key={e.name}
              className="flex flex-wrap items-baseline justify-between gap-x-[1em] gap-y-[0.2em] rounded-[1em] border border-[var(--line)] px-[1.2em] py-[0.95em]"
            >
              <p className="text-[1.02em] font-bold text-[var(--ink)]">
                {e.name} <span className="ml-[0.3em] text-[0.8em] font-medium text-[var(--muted)]">{e.detail}</span>
              </p>
              <p className="font-mono-meta text-[0.74em] text-[var(--muted)]">{e.period}</p>
            </li>
          ))}
        </ul>
        <ul className="mt-[0.55em] grid gap-[0.55em] sm:grid-cols-2">
          {PROFILE.credentials.map((c) => (
            <li key={c.name} className="rounded-[1em] bg-[#F4F3EF] px-[1.1em] py-[0.95em]">
              <div className="flex items-baseline justify-between gap-[0.8em]">
                <p className="text-[1.02em] font-bold text-[var(--ink)]">{c.name}</p>
                {c.date && <p className="font-mono-meta shrink-0 text-[0.7em] text-[var(--muted)]">{c.date}</p>}
              </div>
              <p className="mt-[0.25em] text-[0.78em] leading-[1.55] text-[var(--muted)]">{c.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-[2.4em]" aria-labelledby="about-stack">
        <SectionTitle id="about-stack" no="02">
          WET-LAB × DRY-LAB · 기술 스택
        </SectionTitle>
        <div className="mt-[0.9em] grid gap-[0.7em] sm:grid-cols-2">
          {PROFILE.stack.map((group) => {
            const related = group.folderIds.map((id) => byId.get(id)).filter((f): f is FolderEntry => f !== undefined);
            return (
              <div key={group.key} className="flex flex-col rounded-[1em] border border-[var(--line)] px-[1.2em] py-[1.1em]">
                <div className="flex items-baseline justify-between gap-[0.8em]">
                  <p className="text-[1.15em] font-bold tracking-[-0.02em] text-[var(--ink)]">{group.title}</p>
                  <p className="text-[0.72em] text-[var(--muted)]">{group.caption}</p>
                </div>
                <ul className="mt-[0.7em] flex flex-col">
                  {group.items.map((item) => (
                    <li key={item.name} className="border-t border-[var(--line)] py-[0.55em]">
                      <p className="text-[0.92em] font-semibold text-[var(--ink)]">{item.name}</p>
                      <p className="text-[0.8em] leading-[1.6] text-[var(--muted)]">{item.detail}</p>
                    </li>
                  ))}
                </ul>
                {related.length > 0 && (
                  <div className="mt-auto flex flex-wrap gap-[0.4em] pt-[0.7em]">
                    {related.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onNavigate(f.id)}
                        className="group inline-flex items-center gap-[0.4em] rounded-full border border-[var(--line)] px-[0.85em] py-[0.4em] text-[0.68em] font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--teal)]/40 hover:bg-[#F2F8F7] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                      >
                        <span className="font-mono-meta text-[var(--muted)]">No.{padNo(f.no)}</span>
                        {f.doc.name}
                        <ArrowUpRight className="h-[1.1em] w-[1.1em] group-hover:text-[var(--teal)]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-[2.4em]" aria-labelledby="about-workflow">
        <SectionTitle id="about-workflow" no="03">
          SPEC 기반 AI 협업 워크플로우
        </SectionTitle>
        <ol className="mt-[0.9em] flex flex-col gap-[0.55em]">
          {PROFILE.workflow.map((step, k) => (
            <li key={step.title} className="flex gap-[1em] rounded-[1em] bg-[#F4F3EF] px-[1.2em] py-[1em]">
              <span className="font-mono-meta mt-[0.15em] text-[0.8em] font-semibold text-[var(--teal)]">
                {String(k + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="text-[0.98em] font-bold text-[var(--ink)]">{step.title}</p>
                <p className="mt-[0.2em] text-[0.86em] leading-[1.7] text-[var(--ink-soft)]">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-[2.4em]" aria-labelledby="about-award">
        <SectionTitle id="about-award" no="04">
          AWARDS · 수상 이력
        </SectionTitle>
        <div className="mt-[0.9em]">
          {PROFILE.awards.length > 0 ? (
            <ul className="border-t border-[var(--line)]">
              {PROFILE.awards.map((a) => (
                <li key={a.name} className="flex gap-[1.1em] border-b border-[var(--line)] py-[0.85em]">
                  <span className="font-mono-meta mt-[0.2em] w-[4.6em] shrink-0 text-[0.76em] font-semibold text-[var(--teal)]">
                    {a.date}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[1em] font-bold text-[var(--ink)]">{a.name}</p>
                    <p className="mt-[0.15em] text-[0.8em] leading-[1.6] text-[var(--muted)]">{a.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Pending>수상 이력을 정리하고 있습니다.</Pending>
          )}
        </div>
      </section>

      <section className="mt-[2.4em]" aria-labelledby="about-contact">
        <SectionTitle id="about-contact" no="05">
          CONTACT · 링크
        </SectionTitle>
        <ul className="mt-[0.9em] flex flex-col gap-[0.55em]">
          {PROFILE.contacts.map((c) => (
            <li key={c.label}>
              {c.href ? (
                <a
                  href={c.href}
                  target={c.href.startsWith('mailto:') ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="group flex items-center gap-[0.9em] rounded-[0.75em] border border-[var(--line)] px-[1.1em] py-[0.85em] transition-colors hover:border-[var(--teal)]/40 hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                >
                  <span className="w-[5.5em] shrink-0 text-[0.74em] font-medium text-[var(--muted)]">{c.label}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.97em] font-semibold text-[var(--ink)]">{c.value}</span>
                  <ArrowUpRight className="h-[1em] w-[1em] shrink-0 text-[var(--muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--teal)]" />
                </a>
              ) : (
                <div className="flex items-center gap-[0.9em] rounded-[0.75em] border border-dashed border-[var(--line-strong)] px-[1.1em] py-[0.85em]">
                  <span className="w-[5.5em] shrink-0 text-[0.74em] font-medium text-[var(--muted)]">{c.label}</span>
                  <span className="min-w-0 flex-1 text-[0.9em] text-[var(--muted)]">준비 중</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
