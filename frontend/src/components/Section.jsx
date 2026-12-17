function Section({
  id,
  className = '',
  eyebrow,
  title,
  description,
  align = 'center',
  children,
}) {
  return (
    <section id={id} className={`section ${className}`.trim()}>
      <div className="container">
        {(eyebrow || title || description) && (
          <div
            className={`section-heading${align === 'left' ? ' section-heading--left' : ''}`}
          >
            {eyebrow && <span className="section-kicker">{eyebrow}</span>}
            {title && <h2 className="section-title">{title}</h2>}
            {description && <p className="section-description">{description}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

export default Section
