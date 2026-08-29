'use client';
import { useState, useRef, useEffect } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { useDisaster } from '../../context/DisasterContext';
import { api } from '../../lib/api';
import { BrainCircuit, Send, Loader2, AlertCircle, Sparkles, RefreshCw } from 'lucide-react';

export default function AIPage() {
  const { token } = useAuth();
  const { activeDisaster, aiSummary, setAiSummary } = useDisaster();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'I\'m your AI Emergency Response Assistant. I can help with incident analysis, resource recommendations, and response planning.\n\n⚠️ All my responses are AI-generated. Critical decisions should be confirmed by human operators.', isAI: true },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e) {
    e?.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(m => [...m, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const response = await api.aiAssistant(userMsg, { disaster_id: activeDisaster?.id }, token);
      setMessages(m => [...m, {
        role: 'assistant',
        content: response.response || 'No response generated.',
        isAI: true,
        disclaimer: response.disclaimer,
      }]);
    } catch (err) {
      setMessages(m => [...m, {
        role: 'assistant',
        content: `Error: ${err.message}. The AI service may be unavailable. Try again or contact your administrator.`,
        isAI: true,
        isError: true,
      }]);
    } finally {
      setLoading(false);
    }
  }

  async function refreshSummary() {
    if (!activeDisaster?.id || summaryLoading) return;
    setSummaryLoading(true);
    try {
      const { summary } = await api.getSituationSummary(activeDisaster.id, token);
      setAiSummary(summary);
    } catch (err) {
      console.warn('Failed to refresh AI summary:', err.message);
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <AppLayout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-140px)]">
        {/* Chat panel */}
        <div className="lg:col-span-2 flex flex-col bg-[#111d33]/80 border border-[#1a2d45] rounded-xl backdrop-blur overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1a2d45]">
            <BrainCircuit size={18} className="text-purple-400" />
            <span className="text-sm font-medium text-white">AI Emergency Assistant</span>
            <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">AI-Assisted</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-amber-500/20 text-white border border-amber-500/20'
                    : msg.isError
                      ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                      : 'bg-[#0a1628] text-slate-300 border border-[#1a2d45]'
                }`}>
                  {msg.isAI && !msg.isError && (
                    <div className="flex items-center gap-1.5 mb-2 text-[10px] text-purple-400">
                      <Sparkles size={10} /> AI-Generated Response
                    </div>
                  )}
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  {msg.disclaimer && (
                    <p className="text-[10px] text-slate-500 mt-2 flex items-center gap-1">
                      <AlertCircle size={9} /> {msg.disclaimer}
                    </p>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-[#0a1628] border border-[#1a2d45] rounded-xl px-4 py-3">
                  <Loader2 size={16} className="text-purple-400 animate-spin" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={sendMessage} className="flex items-center gap-2 p-3 border-t border-[#1a2d45]">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about the current situation, request analysis, or get recommendations..."
              className="flex-1 bg-[#0a1628] border border-[#1a2d45] rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-purple-500/50"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()}
              className="p-2.5 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 disabled:opacity-40 transition-colors">
              <Send size={16} />
            </button>
          </form>
        </div>

        {/* Situation summary panel */}
        <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl backdrop-blur overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a2d45]">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-amber-400" />
              <span className="text-sm font-medium text-white">Situation Summary</span>
            </div>
            <button onClick={refreshSummary} disabled={summaryLoading}
              className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors">
              <RefreshCw size={14} className={summaryLoading ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {aiSummary ? (
              <div className="space-y-4 text-xs">
                <div>
                  <div className="text-[10px] text-purple-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Sparkles size={9} /> AI-Assisted Analysis
                  </div>
                  <p className="text-slate-300">{aiSummary.overallStatus || 'Analyzing...'}</p>
                </div>

                {aiSummary.criticalIssues?.length > 0 && (
                  <div>
                    <div className="text-red-400 font-medium mb-1">Critical Issues</div>
                    <ul className="space-y-1">
                      {aiSummary.criticalIssues.map((issue, i) => (
                        <li key={i} className="text-slate-400 flex items-start gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-red-400 mt-1.5 flex-shrink-0" />
                          {issue}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiSummary.resourceGaps?.length > 0 && (
                  <div>
                    <div className="text-orange-400 font-medium mb-1">Resource Gaps</div>
                    <ul className="space-y-1">
                      {aiSummary.resourceGaps.map((gap, i) => (
                        <li key={i} className="text-slate-400 flex items-start gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-orange-400 mt-1.5 flex-shrink-0" />
                          {gap}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiSummary.recommendations?.length > 0 && (
                  <div>
                    <div className="text-emerald-400 font-medium mb-1">Recommendations</div>
                    <ul className="space-y-1">
                      {aiSummary.recommendations.map((rec, i) => (
                        <li key={i} className="text-slate-400 flex items-start gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiSummary.riskLevel && (
                  <div className={`px-3 py-2 rounded-lg text-center font-mono font-bold ${
                    aiSummary.riskLevel === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                    aiSummary.riskLevel === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                    'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}>
                    RISK LEVEL: {aiSummary.riskLevel}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <BrainCircuit size={32} className="text-slate-600 mx-auto mb-3" />
                <p className="text-sm text-slate-500 mb-3">No AI summary available</p>
                <button onClick={refreshSummary} disabled={summaryLoading || !activeDisaster}
                  className="px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg text-xs hover:bg-purple-500/30 disabled:opacity-40 transition-colors">
                  {summaryLoading ? 'Generating...' : 'Generate Summary'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
