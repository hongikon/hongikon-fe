import { useEffect, useMemo, useRef, useState } from 'react'
import { PanResponder, Platform, ScrollView, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { describeRoutes } from '../../../utils/map/route/routeLabels'
import { DRAG_START_PX, PAGE_GAP, SETTLE_MS, dragTargetIndex } from '../../../utils/map/route/routeOptions'
import type { RouteOptionsProps } from '../../../components/map/route/RouteOptions'

/** RouteOptions 의 상태·효과·핸들러. 화면 파일은 이 훅을 불러 그리기만 한다. */
export function useRouteOptions({ routes, selectedIndex, onSelect }: Pick<RouteOptionsProps, 'routes' | 'selectedIndex' | 'onSelect'>) {
  const [width, setWidth] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const texts = describeRoutes(routes);
  const page = width + PAGE_GAP * 2;

  // 밖에서 고른 길이 바뀌면(새 경로는 0번부터) 그 카드로 옮긴다.
  useEffect(() => {
    if (page > 0)
      scrollRef.current?.scrollTo({ x: selectedIndex * page, animated: true });
  }, [selectedIndex, page]);
  useEffect(
    () => () => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
    },
    [],
  );

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = event.nativeEvent.contentOffset.x;
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const index = Math.max(
        0,
        Math.min(routes.length - 1, Math.round(x / page)),
      );
      if (index !== selectedIndex) onSelect(index);
    }, SETTLE_MS);
  };
  // 웹(PC)은 마우스로 가로 스크롤을 할 수 없어, 누른 채 좌우로 끌면 카드가 따라오고 놓으면 넘긴다(12-01 사용자).
  // 휴대폰(앱·모바일 웹 터치)은 네이티브 가로 스크롤이 그대로 넘긴다 — 둘이 부딪히지 않게 웹에서만 붙인다.
  const latest = useRef({ selectedIndex, page, count: routes.length, onSelect });
  latest.current = { selectedIndex, page, count: routes.length, onSelect };
  const dragFrom = useRef(0);
  const dragHandlers = useMemo(() => {
    if (Platform.OS !== 'web') return undefined;
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        latest.current.count > 1 && Math.abs(g.dx) > DRAG_START_PX && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        dragFrom.current = latest.current.selectedIndex;
      },
      onPanResponderMove: (_, g) => {
        scrollRef.current?.scrollTo({ x: dragFrom.current * latest.current.page - g.dx, animated: false });
      },
      onPanResponderRelease: (_, g) => {
        const { page: p, count, selectedIndex: current, onSelect: select } = latest.current;
        const target = dragTargetIndex(dragFrom.current, g.dx, p, count);
        scrollRef.current?.scrollTo({ x: target * p, animated: true });
        if (target !== current) select(target);
      },
      onPanResponderTerminate: () => {
        scrollRef.current?.scrollTo({ x: latest.current.selectedIndex * latest.current.page, animated: true });
      },
    }).panHandlers;
  }, []);

  return { width, setWidth, scrollRef, texts, page, handleScroll, dragHandlers }
}
