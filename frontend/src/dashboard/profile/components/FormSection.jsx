function FormSection({ id, title, description, icon: Icon, children }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="profile-form-section" id={id}>
      <header className="profile-form-section-heading">
        <span className="profile-section-icon">
          <Icon aria-hidden="true" />
        </span>
        <div>
          <h2 id={`${id}-heading`}>{title}</h2>
          <p>{description}</p>
        </div>
      </header>
      {children}
    </section>
  )
}

export default FormSection
