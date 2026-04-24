'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface SearchResult {
  id: number;
  page: number;
  has_table: boolean;
  text: string;
  score: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sourcePages?: number[];
}

function highlight(text: string, query: string): string {
  if (!query.trim()) return escapeHtml(text);
  const terms = query.toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 2);
  let out = escapeHtml(text);
  for (const t of terms) {
    const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    out = out.replace(re, '<mark>$1</mark>');
  }
  return out;
}

function escapeHtml(s: string) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

export default function Home() {
  const [tab, setTab] = useState<'search' | 'chat'>('search');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchDone, setSearchDone] = useState(false);

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<{ role: string; content: string }[]>([]);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  const doSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchDone(false);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      setSearchResults(data.results || []);
      setSearchDone(true);
    } catch {
      setSearchResults([]);
      setSearchDone(true);
    } finally {
      setSearching(false);
    }
  }, [searchQuery]);

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput('');

    // Reset textarea height
    if (chatInputRef.current) {
      chatInputRef.current.style.height = 'auto';
    }

    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);
    setChatLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, history: chatHistory }),
      });
      const data = await res.json();

      if (data.error) {
        setMessages([...newMessages, {
          role: 'assistant',
          content: `⚠️ Error: ${data.error}`,
        }]);
      } else {
        setMessages([...newMessages, {
          role: 'assistant',
          content: data.reply,
          sourcePages: data.sourcePages,
        }]);
        // Update clean history for next turn
        setChatHistory(prev => [
          ...prev,
          { role: 'user', content: userMsg },
          { role: 'assistant', content: data.reply },
        ]);
      }
    } catch {
      setMessages([...newMessages, {
        role: 'assistant',
        content: '⚠️ Network error. Please try again.',
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const autoResize = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>

      {/* HEADER */}
      <header style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{
          width: 38, height: 38,
          background: 'var(--accent)',
          borderRadius: 9,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20, flexShrink: 0,
        }}>📋</div>
        <div>
          <div style={{
            fontFamily: "'DM Serif Display', serif",
            fontSize: 16,
            color: 'var(--accent2)',
            lineHeight: 1.2,
          }}>SoA 2022 Reference</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>
            Scales of Accommodation for Defence Services
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            background: 'var(--surface2)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '4px 12px',
            fontSize: 11,
            color: 'var(--muted)',
          }}>
            392 pages · 1,579 sections
          </div>
        </div>
      </header>

      {/* TABS */}
      <div style={{
        display: 'flex',
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '0 20px',
      }}>
        {(['search', 'chat'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '10px 18px',
              fontSize: 13,
              fontWeight: 500,
              color: tab === t ? 'var(--accent2)' : 'var(--muted)',
              background: 'none',
              border: 'none',
              borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent',
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.15s',
            }}
          >
            {t === 'search' ? '🔍 Search' : '💬 AI Chat'}
          </button>
        ))}
      </div>

      {/* CONTENT */}
      <div style={{
        flex: 1,
        maxWidth: 860,
        width: '100%',
        margin: '0 auto',
        padding: '24px 20px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
      }}>

        {/* SEARCH TAB */}
        {tab === 'search' && (
          <div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && doSearch()}
                placeholder="e.g. colonel quarters, hospital scale, dining hall JCO..."
                style={{
                  flex: 1,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '12px 16px',
                  fontSize: 15,
                  color: 'var(--text)',
                  fontFamily: 'inherit',
                  outline: 'none',
                }}
                onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                onBlur={e => (e.target.style.borderColor = 'var(--border)')}
              />
              <button
                onClick={doSearch}
                disabled={searching}
                style={{
                  background: 'var(--accent)',
                  color: '#0d0f14',
                  border: 'none',
                  borderRadius: 'var(--radius)',
                  padding: '12px 22px',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: searching ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                  opacity: searching ? 0.7 : 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </div>

            {/* Results */}
            {!searchDone && (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>📖</div>
                <div style={{ fontSize: 16, color: 'var(--text)', marginBottom: 8 }}>Search the document</div>
                <div style={{ fontSize: 13, lineHeight: 1.7 }}>
                  Type any keyword to instantly find relevant sections.<br />
                  Works offline — no internet needed for search.
                </div>
              </div>
            )}

            {searchDone && searchResults.length === 0 && (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>🔎</div>
                <div style={{ fontSize: 15, color: 'var(--text)' }}>No results found</div>
                <div style={{ fontSize: 13, marginTop: 8 }}>Try different keywords</div>
              </div>
            )}

            {searchResults.length > 0 && (
              <div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>
                  {searchResults.length} relevant sections found
                </div>
                {searchResults.map((r, n) => (
                  <div key={r.id} style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    padding: '16px',
                    marginBottom: 12,
                  }}>
                    <div style={{
                      fontSize: 11,
                      color: 'var(--accent)',
                      fontWeight: 600,
                      marginBottom: 8,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      display: 'flex',
                      gap: 12,
                    }}>
                      <span>Result {n + 1}</span>
                      <span>Page {r.page}</span>
                      {r.has_table && <span style={{ color: 'var(--accent2)' }}>📊 Contains Table</span>}
                    </div>
                    <div
                      style={{
                        lineHeight: 1.75,
                        color: 'var(--text)',
                        whiteSpace: 'pre-wrap',
                        fontFamily: r.has_table ? 'monospace' : 'inherit',
                        fontSize: r.has_table ? 12 : 13,
                      }}
                      dangerouslySetInnerHTML={{
                        __html: highlight(
                          r.text.length > 700 ? r.text.slice(0, 700) + '...' : r.text,
                          searchQuery
                        )
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            <style>{`mark { background: rgba(201,168,76,0.35); color: var(--accent2); border-radius: 2px; padding: 0 2px; }`}</style>
          </div>
        )}

        {/* CHAT TAB */}
        {tab === 'chat' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: 'calc(100vh - 180px)' }}>
            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {messages.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
                  <div style={{ fontSize: 48, marginBottom: 16 }}>🤖</div>
                  <div style={{ fontSize: 16, color: 'var(--text)', marginBottom: 8 }}>Ask anything about SoA 2022</div>
                  <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                    Ask questions in plain English — ranks, scales, room sizes, special facilities.<br />
                    The AI reads the actual document to answer accurately.
                  </div>
                  <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                    {[
                      'What is the mess room area for a JCO mess of 11-15 JCOs?',
                      'What is the floor area for officers mess with 5-10 officers?',
                      'What is the gymnasium hall size for Class I station?',
                      'How many tennis courts are authorised for 50 officers?',
                    ].map(q => (
                      <button
                        key={q}
                        onClick={() => { setChatInput(q); chatInputRef.current?.focus(); }}
                        style={{
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          borderRadius: 20,
                          padding: '6px 14px',
                          fontSize: 12,
                          color: 'var(--muted)',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          transition: 'all 0.15s',
                        }}
                        onMouseOver={e => {
                          (e.target as HTMLButtonElement).style.borderColor = 'var(--accent)';
                          (e.target as HTMLButtonElement).style.color = 'var(--accent)';
                        }}
                        onMouseOut={e => {
                          (e.target as HTMLButtonElement).style.borderColor = 'var(--border)';
                          (e.target as HTMLButtonElement).style.color = 'var(--muted)';
                        }}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, animation: 'fadeUp 0.3s ease' }}>
                  <div style={{
                    width: 32, height: 32,
                    borderRadius: 8,
                    background: msg.role === 'user' ? 'var(--surface2)' : 'var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 15, flexShrink: 0, marginTop: 2,
                  }}>
                    {msg.role === 'user' ? '👤' : '📋'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: 11, color: 'var(--muted)', marginBottom: 4,
                      fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px',
                    }}>
                      {msg.role === 'user' ? 'You' : 'SoA Assistant'}
                    </div>
                    <div style={{
                      background: msg.role === 'user' ? 'var(--surface2)' : 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)',
                      padding: '12px 16px',
                      fontSize: 14,
                      lineHeight: 1.75,
                      color: 'var(--text)',
                      whiteSpace: 'pre-wrap',
                    }}>
                      {msg.content}
                    </div>
                    {msg.sourcePages && msg.sourcePages.length > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
                        📄 Sources: Pages {msg.sourcePages.join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: 'var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 15, flexShrink: 0,
                  }}>📋</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>SoA Assistant</div>
                    <div style={{
                      background: 'var(--surface)', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)', padding: '14px 16px',
                      display: 'flex', gap: 5, alignItems: 'center',
                    }}>
                      {[0, 0.2, 0.4].map((delay, i) => (
                        <div key={i} style={{
                          width: 7, height: 7, borderRadius: '50%',
                          background: 'var(--accent)',
                          animation: `bounce 1.2s ${delay}s infinite`,
                        }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input area */}
            <div style={{
              display: 'flex', gap: 10,
              paddingTop: 16,
              borderTop: '1px solid var(--border)',
            }}>
              <textarea
                ref={chatInputRef}
                value={chatInput}
                onChange={e => { setChatInput(e.target.value); autoResize(e.target); }}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                placeholder="Ask about scales, ranks, facilities... (Enter to send)"
                rows={1}
                style={{
                  flex: 1,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  padding: '12px 16px',
                  fontSize: 14,
                  color: 'var(--text)',
                  fontFamily: 'inherit',
                  outline: 'none',
                  resize: 'none',
                  minHeight: 48,
                  maxHeight: 120,
                  lineHeight: 1.5,
                }}
                onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                onBlur={e => (e.target.style.borderColor = 'var(--border)')}
              />
              <button
                onClick={sendChat}
                disabled={chatLoading || !chatInput.trim()}
                style={{
                  background: 'var(--accent)',
                  color: '#0d0f14',
                  border: 'none',
                  borderRadius: 'var(--radius)',
                  padding: '12px 22px',
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: (chatLoading || !chatInput.trim()) ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                  opacity: (chatLoading || !chatInput.trim()) ? 0.5 : 1,
                  alignSelf: 'flex-end',
                  height: 48,
                }}
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-6px); opacity: 1; }
        }
        input::placeholder, textarea::placeholder { color: var(--muted); }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
