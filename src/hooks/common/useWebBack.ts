import { useEffect, useRef } from 'react'
import { openWebBackEntry } from '../../lib/webBackStack'

/** 웹: visible 인 동안 브라우저 뒤로가기로 onClose 가 불리게 한다. */
export function useWebBack(visible: boolean, onClose: (() => void) | undefined) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const enabled = visible && onClose !== undefined
  useEffect(() => {
    if (!enabled) return
    return openWebBackEntry(() => onCloseRef.current?.())
  }, [enabled])
}
