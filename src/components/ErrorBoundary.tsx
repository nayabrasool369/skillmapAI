import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SkillMap ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F8FF] dark:bg-[#0B1224] text-[#101B35] dark:text-[#F5F8FF] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#E14D56]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-lg font-semibold">Something interrupted your session</h2>
            </div>
            <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3978F6] text-white text-sm font-medium hover:bg-[#2B66DF] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload SkillMap AI
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
