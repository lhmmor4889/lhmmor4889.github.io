import { memo, useEffect, useRef } from 'react';
import { assetUrl } from '../lib/projects';

interface VideoSlotProps {
  /** public 기준 영상 경로 (videos/fitif.mp4) — 부모가 useMediaReady 로 열리는 것을 확인한 뒤에만 그린다 */
  src: string;
  poster?: string;
  /** true 일 때만 재생하고 LIVE 배지를 켠다 — 스택이 한 장만 true 로 준다(평소 포커스 폴더, 패널이 열리면 열린 폴더) */
  playing: boolean;
  label: string;
  /** 부모 상자를 꽉 채운다 (폴더 앞면 풀블리드). 모서리는 부모가 자른다. 기본은 16:10 프레임 */
  fill?: boolean;
  /** 재생 중 오류 — 부모가 에디토리얼 앞면으로 돌아간다 */
  onFail?: () => void;
}

/**
 * 프로젝트 폴더의 실제 시연 영상 (무음 · 자동 재생 · 반복). 영상이 없을 때 대신 그리던 가짜 대시보드 목업은 없앴다 —
 * 부모(ProjectCardFace)가 실제 파일이 열릴 때만 이 슬롯을 그리고, 아니면 에디토리얼 앞면을 쓴다. 상세 패널에는 영상을 두지 않는다.
 * 프레임 자체가 inline-size 컨테이너라 안쪽 배지 크기는 프레임 너비(cqw)를 따른다.
 */
export const VideoSlot = memo(function VideoSlot({ src, poster, playing, label, fill = false, onFail }: VideoSlotProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (playing) {
      // 자동 재생이 막혀도(절전 모드 등) 조용히 첫 프레임에 머문다
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [playing, src]);

  return (
    <div className={fill ? 'video-slot video-slot--fill' : 'video-slot'} role="img" aria-label={`${label} 시연 영상`}>
      <video
        ref={ref}
        key={src}
        className="absolute inset-0 h-full w-full object-cover"
        // assetUrl = `${import.meta.env.BASE_URL}${src.replace(/^\/+/, '')}` — 개발 서버·GitHub Pages 모두 같은 경로
        src={assetUrl(src)}
        poster={poster ? assetUrl(poster) : undefined}
        // 무한 루프 스택에 같은 폴더가 여러 장 마운트되므로 자동 재생은 재생 대상(맨 앞·펼친 폴더) 한 장에만 건다
        autoPlay={playing}
        muted
        loop
        playsInline
        preload={playing ? 'auto' : 'metadata'}
        onError={onFail}
      />
      {/* 재생 중인 한 장에만 ● LIVE — 멈춘 카드는 배지를 숨겨 시선이 흩어지지 않게 */}
      <span className="video-slot-badge" data-live={playing ? '1' : undefined} aria-hidden={!playing}>
        <span className="video-slot-dot" />
        LIVE
      </span>
    </div>
  );
});
