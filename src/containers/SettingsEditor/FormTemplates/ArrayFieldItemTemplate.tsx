import { ArrayFieldTemplateItemType } from '@rjsf/utils'
import { $Any } from '@types'
import { Button } from '@ynput/ayon-react-components'
import styled from 'styled-components'

const ArrayItemControls = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  gap: 5px;

  button {
    border-radius: 50%;
    width: 30px;
    height: 30px;
  }
`
const FormArrayFieldItem = styled.div`
  flex-grow: 1;
  display: flex;
  flex-direction: row;
  gap: var(--base-gap-large);

  margin-right: 4px;

  .panel-content {
    flex-grow: 1;
  }
`

const DeleteButton = styled(Button)`
  /* on hover show red */
  &:hover {
    background-color: var(--md-sys-color-error-container);
  }
`

type Props = ArrayFieldTemplateItemType & {
  /** The schema of the list this item is in */
  listSchema: $Any
  /** Marks the list changed */
  onChange?: () => void
}

const ArrayItemTemplate = (props: Props) => {
  const listSchema = props.listSchema || {}
  // a list can name items it must keep (requiredItems)
  const itemName = (props.children as $Any)?.props?.formData?.name
  const undeletable = !!itemName && (listSchema.requiredItems || []).includes(itemName)

  const onRemoveItem = () => {
    props.onChange?.()
    props.onDropIndexClick(props.index)()
  }

  const rmButton = props.hasRemove && !listSchema.disabled && (
    <ArrayItemControls>
      <DeleteButton
        onClick={onRemoveItem}
        icon="delete"
        className="delete"
        disabled={undeletable}
      />
    </ArrayItemControls>
  )

  return (
    <FormArrayFieldItem>
      {props.children}
      {rmButton}
    </FormArrayFieldItem>
  )
}

export default ArrayItemTemplate
