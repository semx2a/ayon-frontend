import { ComponentType } from 'react'
import { $Any } from '@types'
import AccessWidget from './AccessWidget'
import {
  CodeInput,
  ColorInput,
  HierarchyInput,
  IconInput,
  LabelInput,
  NumberInput,
  PermissionInput,
  SettingInputProps,
  TextareaInput,
  TextInput,
} from './SettingInputs'
import { getTextInputKind, TextInputKind } from './widgetKinds'

const TEXT_INPUTS: Record<TextInputKind, ComponentType<SettingInputProps>> = {
  text: TextInput,
  number: NumberInput,
  permission: PermissionInput,
  color: ColorInput,
  icon: IconInput,
  label: LabelInput,
  textarea: TextareaInput,
  code: CodeInput,
  hierarchy: HierarchyInput,
}

/** The input `TextWidget` draws for a string or number setting */
export const getTextInput = (schema: $Any) => TEXT_INPUTS[getTextInputKind(schema)]

const FIELD_WIDGETS: Record<string, ComponentType<$Any>> = {
  access: AccessWidget,
}

/** A widget that replaces RJSF's own field for the whole value, if the schema asks for one */
export const getFieldWidget = (schema: $Any): ComponentType<$Any> | undefined =>
  FIELD_WIDGETS[schema?.widget]
