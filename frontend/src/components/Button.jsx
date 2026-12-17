import { Link } from 'react-router-dom'

function Button({ to, href, variant = 'primary', size, className = '', children, ...props }) {
  const classes = ['btn', `btn-${variant}`, size === 'small' ? 'btn-small' : '', className]
    .filter(Boolean)
    .join(' ')

  if (to) {
    return (
      <Link className={classes} to={to} {...props}>
        {children}
      </Link>
    )
  }

  if (href) {
    return (
      <a className={classes} href={href} {...props}>
        {children}
      </a>
    )
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  )
}

export default Button
