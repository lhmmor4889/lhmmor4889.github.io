import { useEffect, useState } from 'react';
import { assetUrl } from './projects';

/*
 * 폴더의 실제 미디어(시연 영상 · 기관 이미지)가 열리는지 미리 확인한다.
 * 실제 파일이 열릴 때만 풀블리드 미디어 앞면을 보이고, 아니면 에디토리얼 앞면을 쓴다 —
 * 파일이 없을 때 가짜 목업이나 깨진 이미지 아이콘, 빈 검은 화면이 비칠 틈이 없다.
 * 무한 루프 스택에서 같은 폴더가 여러 번 마운트되므로 결과(와 진행 중인 확인)를 모듈에 기억한다.
 * Vite 개발 서버는 없는 파일에 index.html 을 돌려주는데, 이것도 이미지·영상으로 읽히지 않아 실패로 잡힌다.
 */

export type MediaKind = 'image' | 'video';

const status = new Map<string, boolean>();
const pending = new Map<string, Promise<boolean>>();

function probe(url: string, kind: MediaKind): Promise<boolean> {
  const known = status.get(url);
  if (known !== undefined) return Promise.resolve(known);
  const running = pending.get(url);
  if (running) return running;

  const task = new Promise<boolean>((resolve) => {
    if (kind === 'image') {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
      return;
    }
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'metadata';
    const done = (ok: boolean) => {
      video.onloadedmetadata = null;
      video.onerror = null;
      // 확인용 요소는 바로 놓아 준다 (실제 재생은 VideoSlot 이 따로 한다)
      video.removeAttribute('src');
      video.load();
      resolve(ok);
    };
    video.onloadedmetadata = () => done(true);
    video.onerror = () => done(false);
    video.src = url;
  }).then((ok) => {
    status.set(url, ok);
    pending.delete(url);
    return ok;
  });
  pending.set(url, task);
  return task;
}

/**
 * src(public 기준 경로)의 미디어가 실제로 열리면 true. 확인 전·실패·경로 없음이면 false.
 * 두 번째 값은 재생·표시 중 오류가 나면 부르는 함수 — 이후 같은 파일은 실패로 기억한다.
 */
export function useMediaReady(src: string | undefined, kind: MediaKind): [boolean, () => void] {
  const url = src ? assetUrl(src) : null;
  const [ready, setReady] = useState<{ url: string | null; ok: boolean }>(() => ({
    url,
    ok: url !== null && status.get(url) === true,
  }));

  useEffect(() => {
    if (!url) return;
    let alive = true;
    void probe(url, kind).then((ok) => {
      if (alive) setReady({ url, ok });
    });
    return () => {
      alive = false;
    };
  }, [url, kind]);

  const fail = () => {
    if (!url) return;
    status.set(url, false);
    setReady({ url, ok: false });
  };
  // 같은 자리에서 경로가 바뀌면(상세 패널의 폴더 이동) 새 경로의 확인 결과가 올 때까지 false
  return [url !== null && ready.url === url && ready.ok, fail];
}
