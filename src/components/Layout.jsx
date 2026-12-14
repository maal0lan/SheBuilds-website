import { Outlet, useLocation } from 'react-router'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'

// "Skip to main content" — the first focusable element on every page, so keyboard
// and screen-reader users don't have to Tab through the whole navbar before
// reaching content. Hidden by default, brutal and obvious on focus (matches the
// neobrutalist button style: pill, border-2 border-ink, shadow-brutal press effect).
function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:border-2 focus:border-ink focus:bg-accent focus:text-ink focus:px-5 focus:py-2 focus:shadow-brutal transition motion-reduce:transition-none"
    >
      Skip to main content
    </a>
  )
}

function Layout() {
  // A new key per page resets the error boundary when the visitor navigates away
  const { pathname } = useLocation()
  return (
    <div className="min-h-screen flex flex-col">
      <SkipLink />
      <Navbar />
      {/* tabIndex=-1 makes the landmark programmatically focusable so the skip link
          actually moves focus here (not just scrolls). Not in the tab order. */}
      <main id="main-content" tabIndex={-1} className="flex-1">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}

export default Layout
