import { Link, NavLink } from 'react-router'
import { toolPath } from '../lib/registry.js'

/** A link to a tool page. Always uses toolPath(), so the trailing slash is never missed. */
export function ToolLink({ slug, ...props }) {
  return <Link to={toolPath(slug)} {...props} />
}

/** Like ToolLink, but marks the current page with aria-current="page". */
export function ToolNavLink({ slug, ...props }) {
  return <NavLink to={toolPath(slug)} end {...props} />
}
