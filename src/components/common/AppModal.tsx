import { Modal, type ModalProps, type NativeSyntheticEvent } from 'react-native'
import { useWebBack } from '../../hooks/common/useWebBack'

/** react-native Modal 에 웹 브라우저 뒤로가기를 붙인 것. onRequestClose 가 있으면 뒤로가기가 창을 닫는다. */
export default function AppModal({ visible = true, onRequestClose, ...props }: ModalProps) {
  useWebBack(visible, onRequestClose ? () => onRequestClose({} as NativeSyntheticEvent<unknown>) : undefined)
  return <Modal visible={visible} onRequestClose={onRequestClose} {...props} />
}
