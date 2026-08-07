import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    await runAnalysis(logInput);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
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
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="url(#icon-gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <button className="icon-btn" title="Szukaj">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="url(#icon-gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
          <button className="icon-btn" title="Główna" onClick={() => setChatHistory([])}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="url(#icon-gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </button>
          <button className="icon-btn" title="Historia i raporty">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="url(#icon-gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
            </svg>
          </button>
        </div>
        <div className="sidebar-bottom">
          <button className="icon-btn" title="Ustawienia">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="url(#icon-gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </button>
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
                              <ReactMarkdown>{msg.content}</ReactMarkdown>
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
                <div className="left-actions">
                  <button type="button" className="text-btn">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
                    </svg>
                    Załącznik
                  </button>
                </div>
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
