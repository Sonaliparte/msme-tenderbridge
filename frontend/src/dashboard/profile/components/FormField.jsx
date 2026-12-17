function FormField({ id, label, required = false, help, error, children }) {
  const helpId = help ? `${id}-help` : undefined
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className={`profile-field${error ? ' profile-field--error' : ''}`}>
      <label className="profile-field-label" htmlFor={id}>
        {label}
        {required && (
          <>
            <span aria-hidden="true" className="required-mark"> *</span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </label>
      {children}
      {help && (
        <p className="profile-field-help" id={helpId}>
          {help}
        </p>
      )}
      {error && (
        <p className="profile-field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default FormField
