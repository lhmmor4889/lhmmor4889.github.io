import { CATEGORIES, type CategoryKey } from '../lib/projects';

interface CategoryRailProps {
  active: CategoryKey;
  /** byPointer: 마우스·터치로 누름 (키보드 Enter·Space 는 false) */
  onSelect: (key: CategoryKey, byPointer: boolean) => void;
  hidden?: boolean;
}

/**
 * 좌측 세로 카테고리 타임라인 레일.
 * 배경 상자 없이 무대(웜 오프화이트) 위에 얇은 웜그레이 세로선과 원형 노드만 둔다.
 * 지금 포커스에 있는 폴더의 카테고리만 딥틸 링 + 짙은 차콜 볼드로 강조한다.
 * 좁은 화면에서는 같은 항목을 하단 가로 줄로 접는다.
 */
export function CategoryRail({ active, onSelect, hidden = false }: CategoryRailProps) {
  return (
    <nav aria-label="카테고리" className="category-rail" data-hidden={hidden ? '1' : undefined}>
      <ol className="category-rail-list">
        {CATEGORIES.map((c) => {
          const on = c.key === active;
          return (
            <li key={c.key}>
              <button
                type="button"
                className="category-rail-item"
                data-active={on ? '1' : undefined}
                aria-current={on ? 'true' : undefined}
                // 키보드로 누르면 click 의 detail 이 0 이다
                onClick={(e) => onSelect(c.key, e.detail > 0)}
              >
                <span className="category-rail-node" aria-hidden="true" />
                <span className="category-rail-no font-mono-meta">{c.no}</span>
                <span className="category-rail-label">{c.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
