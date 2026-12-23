// ── Keeps the rest of Todos working when one view fails ────
import { Component } from 'react'

export class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  // Another view gets a fresh try. (A `key` would rebuild the view, and lose what's typed in it.)
  componentDidUpdate(before) { if (this.state.failed && before.view !== this.props.view) this.setState({ failed: false }) }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="page-message" role="alert">
        <h1 className="view-title">This view stopped working</h1>
        <p>Your tasks are still saved in this browser. Try again, or back up in Settings first.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={() => this.setState({ failed: false })}>Try again</button>
          <button type="button" className="btn btn-ghost" onClick={() => location.reload()}>Reload the page</button>
          <button type="button" className="btn btn-ghost" onClick={this.props.onStorage}>Open Storage</button>
        </div>
      </div>
    )
  }
}
