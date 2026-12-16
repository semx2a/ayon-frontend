import { toast } from 'react-toastify'
import { copyToClipboard } from '@shared/util'
import { $Any } from '@types'

type SettingMenuArgs = {
  formContext: $Any
  /** The addon's root group, which removes every override of the level instead */
  isRoot?: boolean
  /** Where the setting is in the data */
  path?: string[]
  /** The setting's entry in `formContext.overrides` */
  override?: $Any
  /** The level the setting is overridden at, or `edit` while it has unsaved changes */
  overrideLevel: string
  formData: $Any
}

/** The right-click menu of a setting, list or group: its override actions, then Copy and Paste */
export const buildSettingMenu = ({
  formContext,
  isRoot,
  path,
  override,
  overrideLevel,
  formData,
}: SettingMenuArgs) => {
  const level = formContext.level
  const model = []

  if (isRoot) {
    model.push({
      label: `Remove all ${level} overrides`,
      disabled: !formContext.onRemoveAllOverrides,
      command: () => formContext.onRemoveAllOverrides(),
    })
  } else {
    // a setting stored with its group is pinned and removed with it
    const overridePath: string[] = override?.inGroup || path || ['root']
    const name = overridePath[overridePath.length - 1]
    if (formContext.onPinOverride)
      model.push({
        label: `Add current ${name} value as ${level} override`,
        command: () => formContext.onPinOverride(overridePath),
        disabled: overrideLevel === level,
      })
    if (formContext.onRemoveOverride)
      model.push({
        label: `Remove ${level} override from ${name}`,
        command: () => formContext.onRemoveOverride(overridePath),
        disabled: overrideLevel !== level,
      })
  }

  model.push(
    {
      label: 'Copy',
      command: () => {
        if (!formData || (Array.isArray(formData) && formData.length === 0)) {
          toast.warn('No data to copy')
          return
        }
        copyToClipboard(JSON.stringify(formData, null, 2))
      },
    },
    {
      label: 'Paste',
      disabled: !formContext.onPasteValue,
      command: () => formContext.onPasteValue(path || []),
    },
  )
  return model
}
