import { Plus, X } from 'lucide-react'

function TagInput({
  id,
  label,
  placeholder,
  values,
  onChange,
  inputValue,
  onInputValueChange,
  help,
  error,
  required = false,
}) {
  const helpId = help ? `${id}-help` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined

  const addValue = () => {
    const trimmed = inputValue.trim()
    if (!trimmed || values.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      onInputValueChange('')
      return
    }

    onChange([...values, trimmed])
    onInputValueChange('')
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      addValue()
    }
  }

  return (
    <div className="tag-field">
      <label className="profile-field-label" htmlFor={id}>
        {label}
        {required && (
          <>
            <span aria-hidden="true" className="required-mark"> *</span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </label>
      <div className="tag-entry-row">
        <input
          autoComplete="off"
          className="profile-input"
          id={id}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : undefined}
          aria-required={required ? 'true' : undefined}
          onChange={(event) => onInputValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          value={inputValue}
        />
        <button
          aria-label={`Add ${label.toLowerCase()}`}
          className="tag-add-button"
          onClick={addValue}
          type="button"
        >
          <Plus aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>
      {help && <p className="profile-field-help" id={helpId}>{help}</p>}
      {error && <p className="profile-field-error" id={errorId} role="alert">{error}</p>}
      {values.length > 0 && (
        <ul aria-label={`${label} list`} className="profile-tag-list">
          {values.map((item, index) => (
            <li className="profile-tag" key={`${item}-${index}`}>
              <span>{item}</span>
              <button
                aria-label={`Remove ${item}`}
                onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
                type="button"
              >
                <X aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default TagInput
