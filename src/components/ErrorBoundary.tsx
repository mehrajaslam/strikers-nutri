import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error) {
          friendly = `Database sync error (${parsed.operationType || 'operation'}): ${parsed.error}`;
        }
      } catch {
        // Keep plain error message
      }

      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-gutter-xl">
          <div className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl max-w-md w-full flex flex-col gap-gutter-base text-center">
            <span className="material-symbols-outlined text-[40px] text-primary mx-auto" aria-hidden="true">
              error_outline
            </span>
            <h1 className="font-headline text-[22px] font-bold text-on-surface">
              Something went wrong
            </h1>
            <p className="font-body text-[14px] text-on-surface-variant break-words">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="clay-btn-primary px-gutter-xl py-gutter-md rounded-md bg-primary text-on-primary font-body text-[14px] font-semibold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
