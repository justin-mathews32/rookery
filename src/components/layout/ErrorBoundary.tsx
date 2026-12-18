import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** Last line of defense: a friendly message instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto mt-24 max-w-md rounded-card bg-panel p-8 text-center shadow-card">
        <h1 className="mb-2 text-xl font-extrabold">Something went wrong</h1>
        <p className="mb-4 text-sm text-muted">The page hit an unexpected problem. Your saved progress is safe. Reloading usually fixes it.</p>
        <p className="mb-4 break-words rounded-control bg-panel-2 p-2 font-mono text-xs text-muted">{this.state.error.message}</p>
        <button
          onClick={() => {
            window.location.hash = '#/analysis';
            window.location.reload();
          }}
          className="rounded-control bg-accent px-5 py-2.5 font-bold text-accent-ink"
        >
          Reload
        </button>
      </div>
    );
  }
}
