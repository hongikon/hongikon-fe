import { Alert, Platform } from 'react-native'

/**
 * 지우기처럼 되돌릴 수 없는 일을 하기 전에 한 번 묻는다. 웹은 RN Alert 버튼이 동작하지 않아 브라우저 confirm 을 쓴다.
 * 고르면 true, 취소하면 false.
 */
export function confirmDestructive(title: string, message: string, confirmLabel: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`))
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: '취소', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) })
  })
}
