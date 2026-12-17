import { Component } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';

// Ошибка в одном экране не должна оставлять белую страницу:
// показываем, что случилось, и даём вернуться к работе
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('StudyFlow: ошибка интерфейса', error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash" role="alert">
        <div className="crash__icon" aria-hidden>
          <TriangleAlert size={22} />
        </div>
        <h2>Что-то пошло не так</h2>
        <p>Этот раздел не смог открыться. Данные в безопасности — они хранятся в браузере.</p>
        <p className="crash__detail">{String(this.state.error?.message || this.state.error)}</p>
        <div className="crash__actions">
          <button type="button" className="btn btn--secondary btn--md" onClick={() => this.setState({ error: null })}>
            <span>Попробовать снова</span>
          </button>
          <button type="button" className="btn btn--primary btn--md" onClick={() => window.location.reload()}>
            <RefreshCw size={16} aria-hidden />
            <span>Перезагрузить</span>
          </button>
        </div>
      </div>
    );
  }
}
