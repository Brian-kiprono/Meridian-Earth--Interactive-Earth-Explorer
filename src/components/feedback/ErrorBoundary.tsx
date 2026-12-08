import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = 'An unexpected interface error occurred.';
    if (error.message.startsWith('{')) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
        displayMessage = parsed.error || `Storage operation (${parsed.operationType ?? 'sync'}) could not be completed.`;
      } catch {
        displayMessage = error.message;
      }
    } else if (error.message) {
      displayMessage = error.message;
    }
    return { hasError: true, message: displayMessage };
  }

  override componentDidCatch(error: Error) {
    console.error('Meridian Earth section error:', error.message);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="m-4 rounded-xl border border-rose-500/40 bg-[#0B0E17] p-4 text-slate-100"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold">
                {this.props.fallbackTitle || 'Section Temporarily Unavailable'}
              </h3>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">{this.state.message}</p>
              <button
                type="button"
                onClick={this.handleReset}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry Section
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
