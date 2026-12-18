import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI.
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        // You can also log the error to an error reporting service
        console.error("Uncaught error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    render() {
        if (this.state.hasError) {
            // You can render any custom fallback UI
            return (
                <div style={{
                    padding: '2rem',
                    textAlign: 'center',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    height: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#f8f9fa',
                    color: '#212529'
                }}>
                    <h1 style={{ fontSize: '2rem', marginBottom: '1rem', color: '#dc3545' }}>Something went wrong.</h1>
                    <p style={{ maxWidth: '600px', margin: '0 auto', lineHeight: '1.6' }}>
                        The application encountered an unexpected error.
                        <br />
                        Please check the console for more details.
                    </p>
                    <div style={{
                        marginTop: '2rem',
                        padding: '1rem',
                        backgroundColor: '#fff',
                        border: '1px solid #dee2e6',
                        borderRadius: '0.5rem',
                        textAlign: 'left',
                        maxWidth: '80%',
                        overflow: 'auto',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                    }}>
                        <code style={{ color: '#d63384' }}>
                            {this.state.error && this.state.error.toString()}
                        </code>
                        <br />
                        <details style={{ marginTop: '1rem', cursor: 'pointer' }}>
                            <summary style={{ outline: 'none' }}>Stack Trace</summary>
                            <pre style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                                {this.state.errorInfo && this.state.errorInfo.componentStack}
                            </pre>
                        </details>
                    </div>
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            marginTop: '2rem',
                            padding: '0.75rem 1.5rem',
                            fontSize: '1rem',
                            color: '#fff',
                            backgroundColor: '#0d6efd',
                            border: 'none',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            transition: 'background-color 0.15s ease-in-out'
                        }}
                        onMouseOver={(e) => e.target.style.backgroundColor = '#0b5ed7'}
                        onMouseOut={(e) => e.target.style.backgroundColor = '#0d6efd'}
                    >
                        Reload Page
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
