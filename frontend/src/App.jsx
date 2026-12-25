import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './App.css';
import { analyzeLog } from './services/api';
import { sampleLogs } from './data/sampleLogs';

function App() {
  const [logInput, setLogInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const messagesEndRef = useRef(null);
  const lastMessageRef = useRef(null); // Ref wskazujący na najnowszą wiadomość

  // Inteligentne sterowanie przewijaniem ekranu (UX-focused scroll)
  useEffect(() => {
    if (loading) {
      // Podczas generowania trzymamy widok na dole, by było widać stan ładowania
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (chatHistory.length > 0) {
      const lastMessage = chatHistory[chatHistory.length - 1];

      // Krótkie opóźnienie daje przeglądarce czas na wyrenderowanie kodu HTML z Markdowna
      setTimeout(() => {
        if (lastMessage.role === 'assistant') {
          // Gdy przychodzi odpowiedź AI, przewijamy dokładnie do jej POCZĄTKU (align-to-top)
          lastMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          // Kiedy pyta użytkownik, standardowo przesuwamy widok do dołu jego pytania
          lastMessageRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 50);
    }
  }, [chatHistory, loading]);

  const runAnalysis = async (rawLog) => {
    const currentPrompt = rawLog.trim();
    if (!currentPrompt || loading) return;

    setLogInput('');

    setChatHistory(prev => [...prev, { role: 'user', content: currentPrompt }]);
    setLoading(true);

    try {
      const data = await analyzeLog(currentPrompt);

      setChatHistory(prev => [...prev, {
        role: 'assistant',
        content: data.ai_analysis,
        detected: data.detected_issue_id,
        runbook: data.raw_runbook_context,
        retrieval: data.retrieval,
        summary: data.log_summary,
        security: data.security,
      }]);
    } catch (error) {
      console.error("Błąd połączenia z backendem:", error);
      setChatHistory(prev => [...prev, {
        role: 'assistant',
        content: error.message,
        isError: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  // Obsługa wysłania formularza (klik przycisku "wyślij")
  const handleSubmit = async (e) => {
    e.preventDefault();
    await runAnalysis(logInput);
  };

  // Obsługa Entera w polu tekstowym (osobne zdarzenie niż wysłanie formularza)
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      runAnalysis(logInput);
    }
  };

  return (
    <div className="app-layout">
      {/* Definicje gradientów wektorowych dla ikon */}
      <svg style={{ width: 0, height: 0, position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="icon-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
      </svg>

      {/* Panel Boczny */}
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="logo-icon">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="url(#icon-gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
          </div>
          <button className="icon-btn" title="Nowy czat" onClick={() => setChatHistory([])}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
        </div>
        <div className="sidebar-bottom">
          <div className="user-avatar">AD</div>
        </div>
      </aside>

      {/* Główna sekcja robocza */}
      <main className="main-content">
        <div className="chat-container">

          <div className="messages-viewport">
            {chatHistory.length === 0 ? (
              <div className="hero-section">
                <h1>
                  Witaj, Zespole <br />
                  <span className="gradient-text">Co dzisiaj diagnozujemy?</span>
                </h1>
                <p className="subtitle">Wklej log błędu poniżej, aby rozpocząć automatyczną analizę RAG.</p>
                <div className="sample-logs" aria-label="Najczęstsze błędy">
                  {sampleLogs.map((sample) => (
                    <button key={sample.label} type="button" disabled={loading} onClick={() => runAnalysis(sample.content)}>
                      <b>{sample.label}</b>
                      <small>{sample.description}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Aktywna konwersacja */
              <div className="conversation-stream">
                {chatHistory.map((msg, index) => {
                  const isLast = index === chatHistory.length - 1;
                  return (
                    <div
                      key={index}
                      className={`message-wrapper ${msg.role}`}
                      ref={isLast ? lastMessageRef : null} // Przypięcie referencji do ostatniego elementu
                    >
                      <div className="message-content">

                        {msg.role === 'user' ? (
                          <div className="user-prompt-box">
                            <span className="prompt-label">Analizowane zapytanie</span>
                            <pre className="prompt-code"><code>{msg.content}</code></pre>
                          </div>
                        ) : (
                          <div className="assistant-response-box">
                            {msg.detected && (
                              <div className="analysis-header">
                                <span className="badge-label">Zidentyfikowano problem</span>
                                <span className="badge">{msg.detected}</span>
                              </div>
                            )}

                            {msg.summary && (
                              <div className="signal-list" aria-label="Wykryte sygnały w logu">
                                {[...msg.summary.http_codes, ...msg.summary.levels, ...msg.summary.exceptions, ...msg.summary.services].map((signal) => (
                                  <span key={signal}>{signal}</span>
                                ))}
                                {msg.security?.masked && <span className="signal-list__security">Zamaskowano dane wrażliwe</span>}
                              </div>
                            )}

                            <div className="analysis-markdown">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                            </div>

                            {msg.runbook && (
                              <div className="runbook-integration">
                                <div className="runbook-title">Procedura z bazy wiedzy (Runbook)</div>
                                <div className="runbook-content">
                                  <p>{msg.runbook}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                      </div>
                    </div>
                  );
                })}

                {/* Stan generowania odpowiedzi */}
                {loading && (
                  <div className="message-wrapper assistant">
                    <div className="message-content assistant-response-box loading-state">
                      <span className="loading-spinner"></span>
                      <span>Trwa generowanie analizy przez system sztucznej inteligencji...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Stabilnie zakotwiczone pole wprowadzania */}
          <div className="input-container">
            <form onSubmit={handleSubmit} className="chat-input-wrapper">
              <textarea
                placeholder="Wklej kolejny log błędu i naciśnij Enter..."
                value={logInput}
                onChange={(e) => setLogInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                maxLength={20000}
              />
              <div className="input-actions">
                {/* Pusty spacer: utrzymuje justify-content:space-between z prawą stroną */}
                <div className="left-actions"></div>
                <div className="right-actions">
                  <span className="char-count">{logInput.length}/20000</span>
                  <button type="submit" className="send-btn" disabled={loading || !logInput.trim()}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </button>
                </div>
              </div>
            </form>
          </div>

        </div>
      </main>
    </div>
  );
}

export default App;