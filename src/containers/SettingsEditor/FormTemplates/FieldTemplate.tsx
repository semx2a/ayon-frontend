import { useMemo } from 'react'
import { Divider } from '@ynput/ayon-react-components'
import SettingsPanel from '../SettingsPanel'
import { useCreateContextMenu } from '@shared/containers/ContextMenu'

import { isEqual, kebabCase } from 'lodash'
import { copyToClipboard } from '@shared/util'
import { $Any } from '@types'
import { FieldTemplateProps } from '@rjsf/utils'
import { CSS } from 'styled-components/dist/types'
import { matchesSearch } from './searchMatcher'
import { isInScope, isInsidePath } from './settingsSchema'
import SearchHidden from './SearchHidden'
import { toast } from 'react-toastify'
import AccessWidget from '../Widgets/AccessWidget'
import clsx from 'clsx'

const arrayContainsArray = (arr1: $Any, arr2: $Any) => {
  return arr1.some((el: $Any) => isEqual(el, arr2))
}

function FieldTemplate(props: FieldTemplateProps) {
  const [contextMenu] = useCreateContextMenu([])

  // a field without a scope of its own (a list item) shows wherever its list does
  if (props.schema.scope !== undefined && !isInScope(props.schema.scope, props.formContext)) {
    return null
  }
  const filterKeys = props.formContext.filterKeys
  const section = props.schema.section

  const divider = useMemo(() => {
    if (props.schema.section && matchesSearch(props.formContext, props.id)) {
      // without a title the divider is a plain line; any child, even a space, makes it a titled one
      const title = props.schema.section !== '---' ? props.schema.section : undefined
      return <Divider>{title}</Divider>
    }

    return <></>
  }, [section, filterKeys])

  // Object fields

  if (props.schema.type === 'object' && props.schema?.widget !== 'access') {
    return (
      <>
        {divider}
        {props.children}
      </>
    )
  }

  // Solve overrides for lists and leaves

  const override = props.formContext.overrides ? props.formContext.overrides[props.id] : null
  const path = override?.path || []

  const fieldChanged = useMemo(() => {
    return arrayContainsArray(props.formContext.changedKeys, path)
  }, [props.formContext.changedKeys, path])

  const overrideLevel = fieldChanged ? 'edit' : override?.level || 'default'
  let labelStyle: CSS.Properties = {}
  if (override) {
    if (override?.inGroup) labelStyle.fontStyle = 'italic'
  }

  // Context menu

  const contextMenuModel = useMemo(() => {
    const rmPath = override?.inGroup || path
    let model = []

    if (props.formContext.onPinOverride)
      model.push({
        label: `Add current ${rmPath[rmPath.length - 1]} value as ${
          props.formContext.level
        } override`,
        command: () => props.formContext.onPinOverride(rmPath),
        disabled: overrideLevel === props.formContext.level,
      })

    if (props.formContext.onRemoveOverride)
      model.push({
        label: `Remove ${props.formContext.level} override from ${rmPath[rmPath.length - 1]}`,
        command: () => props.formContext.onRemoveOverride(rmPath),
        disabled: overrideLevel !== props.formContext.level,
      })

    model.push({
      label: 'Copy',
      command: () => {
        if (!props.formData || (Array.isArray(props.formData) && props.formData.length === 0)) {
          toast.warn('No data to copy')
          return
        }
        copyToClipboard(JSON.stringify(props.formData, null, 2))
      },
    })

    model.push({
      label: 'Paste',
      disabled: !props.formContext.onPasteValue,
      command: () => props.formContext.onPasteValue(path),
    })

    return model
  }, [override, props.formData, path])

  const onContextMenu = (e: $Any) => {
    e.preventDefault()
    // what addons add for this setting (addonSettings.history slot)
    const addonItems = props.formContext.getSettingMenuItems?.(path) ?? []
    contextMenu(e, [...addonItems, ...contextMenuModel])
    if (props.formContext.onSetBreadcrumbs && path) props.formContext.onSetBreadcrumbs(path)
  }

  // Array fields

  if (
    props.schema.type === 'array' &&
    // @ts-ignore
    props.schema.items.type !== 'string' &&
    props.schema.layout !== 'compact'
  ) {
    let classes = []

    for (const changedPath of props.formContext.changedKeys) {
      if (isInsidePath(changedPath, path)) {
        classes.push('obj-override-edit')
        classes.push('group-changed')
        break
      }
    }

    if (!classes.includes('obj-override-edit')) classes.push(`obj-override-${overrideLevel}`)

    return (
      <SearchHidden matches={matchesSearch(props.formContext, props.id)} schemaId={props.id}>
        <SettingsPanel
          objId={props.id}
          title={props.schema.title}
          description={props.schema.description}
          className={classes.join(' ')}
          onClick={() => {
            if (props.formContext.onSetBreadcrumbs && path) props.formContext.onSetBreadcrumbs(path)
          }}
          onContextMenu={onContextMenu}
          currentId={props.formContext.currentId}
          layout={undefined}
          enabledToggler={undefined}
        >
          {props.children}
        </SettingsPanel>
      </SearchHidden>
    )
  }

  // Leaves

  const widgetClass =
    props.schema.type === 'array' && props.schema.layout === 'compact' && props.formData?.length
      ? 'left-border'
      : ''

  // do not show error for color widgets (they are declared as strings, but
  // contains arrays. The error is not relevant for the user)
  //
  // TODO: ignoring errors for now. Too many false positives
  const className = `form-inline-field`
  const classNameWrapper = `${className}-wrapper`
  // let className = `form-inline-field ${
  //   props.errors.props.errors && props.schema.widget !== 'color' ? 'error' : ''
  // }`
  let mainWidget = null
  if (props.schema.widget === 'access') {
    mainWidget = <AccessWidget {...props} />
  } else {
    mainWidget = props.children
  }

  const kebabLabel = kebabCase(props.label || '')

  return (
    <SearchHidden
      matches={matchesSearch(props.formContext, props.id)}
      schemaId={props.id}
      className={clsx(classNameWrapper, `${kebabLabel}-wrapper`)}
    >
      {divider}
      <div
        className={clsx(className, kebabLabel)}
        data-fieldid={props.id}
        onContextMenu={onContextMenu}
        data-tooltip={props.rawDescription}
        data-tooltip-delay={300}
        data-tooltip-as="markdown"
        data-tooltip-position="mouse"
      >
        {props.label && props.schema.title && (
          <div className={`form-inline-field-label ${overrideLevel}`}>
            <span
              onClick={() => {
                if (props.formContext.onSetBreadcrumbs) {
                  if (override?.path) props.formContext.onSetBreadcrumbs(override.path)
                }
              }}
              style={labelStyle}
            >
              <span className="label-text">{props.label}</span>
            </span>
          </div>
        )}

        <div className={`form-inline-field-widget ${widgetClass}`}>{mainWidget}</div>
      </div>
    </SearchHidden>
  )
}

export default FieldTemplate
