import type { $Any } from '@types'

// Which input a setting gets, from its schema. RJSF first picks a widget by the value's
// type (SettingsEditor.jsx), then the `widget` hint of an addon's schema refines it here

/** The inputs of `TextWidget`, for strings and numbers */
export type TextInputKind =
  | 'text'
  | 'number'
  | 'permission'
  | 'color'
  | 'icon'
  | 'label'
  | 'textarea'
  | 'code'
  | 'hierarchy'

const TEXT_WIDGET_HINTS: Partial<Record<string, TextInputKind>> = {
  color: 'color',
  icon: 'icon',
  label: 'label',
  textarea: 'textarea',
  hierarchy: 'hierarchy',
}

export const getTextInputKind = (schema: $Any): TextInputKind => {
  if (['integer', 'number'].includes(schema?.type)) {
    return schema.widget === 'permission' ? 'permission' : 'number'
  }
  if (schema?.widget === 'textarea' && schema.syntax) return 'code'
  return TEXT_WIDGET_HINTS[schema?.widget] ?? 'text'
}

/** A multiselect whose order is part of its value */
export const isOrderedSelect = (schema: $Any, id: string, multiple: boolean) =>
  schema?.widget === 'sortable_multiselect' ||
  // the Applications addon's profiles predate the hint: drop this once its schema sets it
  (multiple && /applications_profiles_\d+_applications$/.test(id))

export type SelectView = 'ordered' | 'switchbox' | 'dropdown'

/** How `SelectWidget` draws an enum. A single value is always a dropdown */
export const getSelectView = (schema: $Any, id: string, multiple: boolean): SelectView => {
  if (!multiple) return 'dropdown'
  if (isOrderedSelect(schema, id, multiple)) return 'ordered'
  return schema?.widget === 'switchbox' ? 'switchbox' : 'dropdown'
}
