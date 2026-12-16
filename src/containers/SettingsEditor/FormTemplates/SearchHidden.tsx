import { HTMLAttributes } from 'react'

type SearchHiddenProps = HTMLAttributes<HTMLDivElement> & {
  /** Whether the content matches the search. One that doesn't stays mounted, but takes no room */
  matches: boolean
  schemaId?: string
}

/** Wraps a field, list or group that the settings search can hide */
const SearchHidden = ({ matches, schemaId, style, ...props }: SearchHiddenProps) => (
  <div
    {...props}
    data-schema-id={schemaId}
    data-hidden={matches ? 'false' : 'true'}
    style={{
      ...style,
      visibility: matches ? 'visible' : 'hidden',
      position: matches ? 'relative' : 'absolute',
      height: matches ? 'auto' : 0,
    }}
  />
)

export default SearchHidden
