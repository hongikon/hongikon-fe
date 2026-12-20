import { useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { extractReportOcr } from '../../../apis/reports'
import { ApiError, getErrorMessage, isCancelledError } from '../../../apis/client'
import type { CroppedPosterResult } from '../../../components/common/PosterCropModal'
import {
  REPORT_CUSTOM_CATEGORY_MAX_LENGTH,
  REPORT_TITLE_MAX_LENGTH,
} from '../../../constants/report'
import { MAX_BASEMENT } from '../../../utils/map/report/reportComposer'
import { PLACE_MAX_LENGTH } from '../../../utils/map/report/reportEdit'
import { mapOcrToFormPatch, type OcrScheduleDraft } from '../../../utils/map/report/reportOcr'
import type { ReportSchedule } from '../../../utils/map/report/reportScheduleState'
import { REPORT_MAX_IMAGES } from '../../../utils/map/report/reports'
import type { ReportComposerForm } from './useReportComposerForm'
import type { ReportImages } from './useReportImages'

export interface PendingPoster {
  uri: string
  width?: number
  height?: number
}

interface UseReportOcrOptions {
  /** 작성창이 열려 있는지(`target !== null`). 닫힐 때 진행 중인 요청을 취소하고 상태를 비운다. */
  active: boolean
  form: ReportComposerForm
  images: ReportImages
  accessToken: string | null
  /**
   * `OcrScheduleDraft` → `ReportSchedule` 변환.
   * `src/utils/map/report/reportScheduleState.ts` 의 실제 필드에 맞춰 호출부에서 넘긴다.
   */
  toReportSchedule: (draft: OcrScheduleDraft) => ReportSchedule
}

/**
 * 제보 작성창의 포스터 OCR 흐름: 사진 선택 → 크롭/90° 회전 → `/reports/ocr` → 폼 자동 채우기.
 * 크롭 직후 결과를 보관해 실패 시 재크롭 없이 다시 시도하거나, 원하면 사진 첨부에 한 번에 넣을 수 있다.
 */
export function useReportOcr({ active, form, images, accessToken, toReportSchedule }: UseReportOcrOptions) {
  const [pendingPoster, setPendingPoster] = useState<PendingPoster | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [blockedPermission, setBlockedPermission] = useState<'camera' | 'library' | null>(null)
  const [filledLabels, setFilledLabels] = useState<string[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [lastCropped, setLastCropped] = useState<CroppedPosterResult | null>(null)

  const abortRef = useRef<AbortController | null>(null)

  const reset = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setPendingPoster(null)
    setLoading(false)
    setError(null)
    setBlockedPermission(null)
    setFilledLabels([])
    setWarnings([])
    setLastCropped(null)
  }

  useEffect(() => {
    if (!active) reset()
  }, [active])

  const handlePickForOcr = async (source: 'camera' | 'library') => {
    if (loading) return
    setError(null)
    setBlockedPermission(null)

    try {
      // Android 앨범은 시스템 사진 선택기(Photo Picker)로 열려 권한이 필요 없다(Play 정책 준수).
      const skipPermission = source === 'library' && Platform.OS === 'android'
      const permission = skipPermission
        ? { granted: true }
        : source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!permission.granted) {
        setBlockedPermission(source)
        setError(
          source === 'camera'
            ? '카메라 권한이 꺼져 있어 포스터를 찍을 수 없어요.'
            : '사진 접근 권한이 꺼져 있어 포스터를 고를 수 없어요.',
        )
        return
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.9,
        allowsEditing: false,
        // iOS HDR HEIC 를 JPEG 로 받아와 SDK 57 ImageManipulator context 손실을 막는다.
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options)
      if (result.canceled || !result.assets[0]) return

      const asset = result.assets[0]
      setPendingPoster({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
      })
    } catch {
      setError(
        source === 'camera'
          ? '이 기기에서는 카메라를 쓸 수 없어요. 앨범에서 골라 주세요.'
          : '포스터를 불러오지 못했어요.',
      )
    }
  }

  const cancelCrop = () => {
    setPendingPoster(null)
  }

  const runOcr = async (cropped: CroppedPosterResult) => {
    if (!accessToken) {
      setError('로그인이 필요해요. 로그인 후 다시 시도해 주세요.')
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLastCropped(cropped)
    setLoading(true)
    setError(null)
    setFilledLabels([])
    setWarnings([])

    try {
      const response = await extractReportOcr(
        { uri: cropped.uri, mimeType: 'image/jpeg' },
        accessToken,
        controller.signal,
      )
      const patch = mapOcrToFormPatch(response, {
        currentBuilding: form.building ? { id: form.building.id, name: form.building.name } : null,
        allowedBuildingFloors: form.buildingFloorItems ? form.buildingFloorItems.map((item) => item.value) : null,
        offCampus: form.offCampus,
        now: form.now,
        maxTitleLength: REPORT_TITLE_MAX_LENGTH,
        maxCustomLabelLength: REPORT_CUSTOM_CATEGORY_MAX_LENGTH,
        maxPlaceLength: typeof PLACE_MAX_LENGTH === 'number' ? PLACE_MAX_LENGTH : 60,
        maxBasement: MAX_BASEMENT,
      })
      console.log('[OCR schedule debug]', {
        startsAt: response.startsAt,
        endsAt: response.endsAt,
        days: response.days,
        detectedDates: response.detectedDates,
        warnings: patch.warnings,
        now: new Date(form.now ?? Date.now()).toString(),
      })

      if (patch.title) form.setTitle(patch.title)
      if (patch.category) form.applyOcrCategory(patch.category, patch.customCategoryLabel)
      if (patch.placeLabel) form.handleChangePlace(patch.placeLabel)

      if (patch.floor !== null) {
        if (form.buildingFloorItems) {
          form.setBuildingFloor(patch.floor)
        } else if (patch.floor < 0) {
          form.setBasement(true)
          form.setFloorNumber(Math.abs(patch.floor))
        } else {
          form.setBasement(false)
          form.setFloorNumber(patch.floor)
        }
      }

      console.log('[OCR apply]', {
        schedule: patch.schedule,
        nextSchedule: patch.schedule ? toReportSchedule(patch.schedule) : null,
        warnings: patch.warnings,
      })
      if (patch.schedule) {
        form.setSchedule(toReportSchedule(patch.schedule))
      }

      setFilledLabels(patch.filledLabels)
      setWarnings(patch.warnings)
      if (patch.filledLabels.length === 0 && patch.warnings.length === 0) {
        setWarnings(['인식된 글씨가 거의 없어요. 글씨가 크게 보이도록 다시 잘라서 시도해 주세요.'])
      }
    } catch (caught) {
      if (isCancelledError(caught)) return
      if (caught instanceof ApiError && caught.serverMessage) {
        setError(caught.serverMessage)
      } else {
        setError(getErrorMessage(caught, '포스터 글씨를 읽지 못했어요. 직접 입력하거나 다시 시도해 주세요.'))
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setLoading(false)
      }
    }
  }

  const handleCropConfirm = (cropped: CroppedPosterResult) => {
    setPendingPoster(null)
    void runOcr(cropped)
  }

  const handleRetry = () => {
    if (lastCropped && !loading) {
      void runOcr(lastCropped)
    }
  }

  const isPosterAttached =
    lastCropped !== null && images.images.some((item) => item.uri === lastCropped.uri)
  const canAttachPoster =
    lastCropped !== null && !isPosterAttached && images.images.length < REPORT_MAX_IMAGES

  const attachPosterToImages = () => {
    if (!lastCropped || !canAttachPoster) return
    images.setImages((prev) =>
      [...prev, { uri: lastCropped.uri, mimeType: 'image/jpeg' }].slice(0, REPORT_MAX_IMAGES),
    )
    images.setPhotoUploadFailed(false)
  }

  return {
    pendingPoster,
    loading,
    error,
    blockedPermission,
    filledLabels,
    warnings,
    canRetry: lastCropped !== null && !loading,
    canAttachPoster,
    isPosterAttached,
    handlePickForOcr,
    cancelCrop,
    handleCropConfirm,
    handleRetry,
    attachPosterToImages,
    reset,
  }
}

export type ReportOcrState = ReturnType<typeof useReportOcr>