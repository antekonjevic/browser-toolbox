import { index, route } from '@react-router/dev/routes'

// Two routes only: the home page, and a catch-all that shows either a tool or
// the 404 page. Because 404.html is served for any unknown address, a single
// catch-all keeps the prerendered 404 page matching whatever address it lands on.
export default [index('site/routes/home.jsx'), route('*', 'site/routes/page.jsx')]
