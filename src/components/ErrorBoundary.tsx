import { Component, ErrorInfo, ReactNode } from 'react';
import { BRAND_INFO } from '../data/initialCatalog';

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
    console.error('Application ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
          <div className="max-w-md rounded-sm border border-ink/15 bg-surface p-8">
            <p className="text-xs font-semibold tracking-wider uppercase text-muted">
              {BRAND_INFO.brandName} · {BRAND_INFO.parentBrand}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              A temporary workspace issue occurred while syncing data. Please reload the page to continue browsing.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-[42px] rounded-sm bg-ink px-5 py-2 text-xs font-semibold text-canvas hover:bg-ink/85 cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
