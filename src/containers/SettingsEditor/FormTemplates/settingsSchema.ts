import type { $Any } from '@types'

type ScopeContext = {
  /** The level being edited: studio, project or site */
  level?: string
  /** A project frozen to its own bundle also edits the studio settings */
  includeStudioScope?: boolean
}

/** Whether `path` is `parentPath` or lies inside it. A missing parent path is the root */
export const isInsidePath = (path: $Any[] | undefined, parentPath: $Any[] | undefined) => {
  const parent = parentPath || []
  const child = path || []
  if (parent.length > child.length) return false
  return parent.every((part, i) => child[i] === part)
}

/** Whether a setting with this `scope` shows at the level being edited */
export const isInScope = (
  scope: string[] | undefined,
  { level, includeStudioScope }: ScopeContext,
) => {
  // a setting declares no scope when it is studio and project
  const validScopes = [...(scope || ['studio', 'project'])]
  if (validScopes.includes('studio') && includeStudioScope && !validScopes.includes('site')) {
    validScopes.push('project')
  }
  return !!level && validScopes.includes(level)
}

/**
 * Names of the properties an object hides: those out of scope, and the siblings
 * of a conditional enum that its value doesn't select
 */
export const getHiddenPropertyNames = (
  schema: $Any,
  formData: $Any,
  context: ScopeContext,
): string[] => {
  let hidden: string[] = []
  for (const [name, property] of Object.entries<$Any>(schema?.properties || {})) {
    if (!isInScope(property?.scope, context)) hidden.push(name)
    if (!property?.conditionalEnum) continue

    const value = formData?.[name]
    // multiselect enums keep their options in items.enum and store an array
    const isMultiselect = Array.isArray(value) || !!property?.items?.enum
    const options: $Any[] = (isMultiselect ? property?.items?.enum : property?.enum) || []
    const selected: $Any[] = isMultiselect ? value || [] : [value]
    hidden = [...hidden, ...options.filter((option) => !selected.includes(option))]
  }
  return hidden
}
