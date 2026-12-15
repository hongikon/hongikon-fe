import { useEffect, useRef } from "react";
import { getPopularGuides } from "../../apis/ask";
import { getPopularNotices, type PopularNotice } from "../../apis/news";
import { guidesFromIds, type GreetingGuide } from "../../utils/ask/askGreeting";

export interface GreetingSources {
  popular: GreetingGuide[];
  trending: GreetingGuide[];
  notices: PopularNotice[];
}

/** 요즘 많이 찾는 안내·지금 뜨는 안내 — 탭을 열 때 한 번 받아 둔다(인사할 때 기다리지 않게). 못 받으면 빈 목록 → 기본 안내. */
export function usePopularGuides() {
  const popularRef = useRef<GreetingSources>({ popular: [], trending: [], notices: [] });
  useEffect(() => {
    const abort = new AbortController();
    getPopularGuides(abort.signal).then(({ ids, trending }) => {
      if (!abort.signal.aborted) popularRef.current = { ...popularRef.current, popular: guidesFromIds(ids), trending: guidesFromIds(trending) };
    });
    getPopularNotices(abort.signal).then((notices) => {
      if (!abort.signal.aborted) popularRef.current = { ...popularRef.current, notices };
    });
    return () => abort.abort();
  }, []);
  return popularRef;
}
