/**
 * 물어보기 동의를 지금 받았다고 볼지. 동의는 계정(서버)에 판과 함께 남기고, 기기에도 한 벌 둔다.
 * - 서버를 읽었으면 서버만 믿는다: 지금 판이 있으면 동의한 것(기기를 바꿔도 다시 묻지 않는다), 없으면 묻는다.
 *   같은 기기를 여러 계정이 쓸 수 있어 기기의 동의를 다른 계정의 동의로 옮겨 적지 않는다.
 * - 서버를 못 읽었으면(오프라인·아직 이 기능이 없는 서버) 기기에 있는 동의만 본다.
 */
export function isConsented(input: { serverVersion: string | null | undefined; serverReachable: boolean; localConsented: boolean; current: string }): boolean {
  return input.serverReachable ? input.serverVersion === input.current : input.localConsented
}
