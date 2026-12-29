import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error, info) {
    // Log for debugging without crashing the entire tab
    console.error('SevaSetu ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Something went wrong</h1>
          <p className="mt-2 max-w-md text-sm text-slate-500">{this.state.message}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={this.handleReload} className="btn-primary">
              <RefreshCw className="h-4 w-4" /> Reload Page
            </button>
            <a href="/" className="btn-secondary">
              <Home className="h-4 w-4" /> Go Home
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
