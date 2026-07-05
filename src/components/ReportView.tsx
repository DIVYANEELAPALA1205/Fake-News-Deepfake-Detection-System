import { useState } from 'react';
import { Verification } from '../types.ts';
import ReactMarkdown from 'react-markdown';
import { 
  AlertTriangle, 
  CheckCircle, 
  ChevronRight, 
  ExternalLink, 
  FileText, 
  HelpCircle, 
  Info, 
  MessageSquare, 
  ThumbsDown, 
  ThumbsUp, 
  Video 
} from 'lucide-react';

interface ReportViewProps {
  report: Verification;
  authToken: string | null;
  onFeedbackSubmitted?: () => void;
}

export default function ReportView({ report, authToken, onFeedbackSubmitted }: ReportViewProps) {
  const [feedbackCorrect, setFeedbackCorrect] = useState<boolean | null>(null);
  const [userNotes, setUserNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const { score, status, title, contentType, explanation, analysisDetails } = report;

  // Visual formatting helpers
  const getStatusConfig = (s: string) => {
    switch (s) {
      case 'genuine':
        return {
          bg: 'bg-green-50 border-green-200 text-green-700',
          dot: 'bg-green-500 animate-pulse',
          label: 'VERIFIED GENUINE',
          icon: <CheckCircle className="w-5 h-5 text-green-600" />
        };
      case 'suspicious':
        return {
          bg: 'bg-orange-100 border-orange-200 text-orange-700',
          dot: 'bg-orange-500 animate-pulse',
          label: 'SUSPICIOUS SIGNAL',
          icon: <AlertTriangle className="w-5 h-5 text-orange-600" />
        };
      case 'manipulated':
        return {
          bg: 'bg-amber-100 border-amber-200 text-amber-700',
          dot: 'bg-amber-500 animate-pulse',
          label: 'MANIPULATED / EDITED',
          icon: <AlertTriangle className="w-5 h-5 text-amber-600" />
        };
      case 'fake':
      default:
        return {
          bg: 'bg-red-50 border-red-200 text-red-700',
          dot: 'bg-red-500 animate-pulse',
          label: 'FABRICATED / FAKE',
          icon: <AlertTriangle className="w-5 h-5 text-red-600" />
        };
    }
  };

  const statusConfig = getStatusConfig(status);

  // Radial score progress configuration
  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const getScoreColor = (val: number) => {
    if (val >= 80) return 'stroke-green-500';
    if (val >= 50) return 'stroke-amber-500';
    return 'stroke-red-500';
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedbackCorrect === null) return;

    setSubmitting(true);
    setSubmitStatus('idle');

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          verificationId: report.id,
          isCorrect: feedbackCorrect,
          userNotes: userNotes,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to submit feedback.');
      }

      setSubmitStatus('success');
      setUserNotes('');
      setFeedbackCorrect(null);
      if (onFeedbackSubmitted) {
        onFeedbackSubmitted();
      }
    } catch (err) {
      console.error(err);
      setSubmitStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id={`report-${report.id}`} className="space-y-6 animate-fade-in text-slate-800">
      {/* Header Info Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          
          <div className="flex-1 space-y-3">
            <div className="flex items-center space-x-2 text-[10px] tracking-wider uppercase font-bold text-slate-400">
              {contentType === 'news' && <FileText className="w-3.5 h-3.5 text-blue-600" />}
              {contentType === 'image' && <Info className="w-3.5 h-3.5 text-blue-600" />}
              {contentType === 'video' && <Video className="w-3.5 h-3.5 text-blue-600" />}
              <span>{contentType} Scanner Report</span>
            </div>
            
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight leading-snug">
              {title}
            </h2>
            
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold tracking-wide uppercase ${statusConfig.bg}`}>
                <span className={`w-2 h-2 rounded-full ${statusConfig.dot}`} />
                <span>{statusConfig.label}</span>
              </span>

              {analysisDetails?.manipulationType && (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold">
                  Type: {analysisDetails.manipulationType}
                </span>
              )}

              {contentType === 'news' && analysisDetails?.biasLevel && (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold">
                  Bias: {analysisDetails.biasLevel.toUpperCase()}
                </span>
              )}
            </div>
          </div>

          {/* Radial Credibility Meter */}
          <div className="flex items-center space-x-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 self-start md:self-auto shadow-sm">
            <div className="relative w-20 h-20">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  className="stroke-slate-200"
                  strokeWidth="6"
                  fill="transparent"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  className={`transition-all duration-1000 ${getScoreColor(score)}`}
                  strokeWidth="6"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-black text-slate-800 leading-none">{score}%</span>
                <span className="text-[9px] font-bold text-slate-400 tracking-wider mt-0.5">SCORE</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Credibility Index</p>
              <p className="text-[10px] text-slate-500 leading-normal max-w-[140px] mt-0.5 font-medium">
                {score >= 80 ? 'High probability of authentic content.' : score >= 50 ? 'Contains warning flags. Verify further.' : 'Extremely high likelihood of fabrication.'}
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* Grid Layout for Detailed Analysis & Media/Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Forensic Details & Explanations (Takes 2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* AI Forensic Explanation */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-4">
              <div className="w-1.5 h-5 bg-blue-600 rounded-sm shrink-0" />
              <h3 className="text-sm font-black tracking-wider text-slate-800 uppercase">
                Forensic Analysis & Explanation
              </h3>
            </div>
            
            <div className="markdown-body max-w-none text-sm text-slate-700 leading-relaxed space-y-4">
              <ReactMarkdown>{explanation}</ReactMarkdown>
            </div>
          </div>

          {/* Feedback/Flag incorrect results */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-4 mb-4">
              <div className="w-1.5 h-5 bg-blue-600 rounded-sm shrink-0" />
              <h3 className="text-sm font-black tracking-wider text-slate-800 uppercase">
                Report Analysis Accuracy (Feedback)
              </h3>
            </div>

            {submitStatus === 'success' ? (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-800 text-xs font-medium">
                <p className="font-bold">Thank you for your report!</p>
                <p className="mt-1">Your feedback has been saved and will be reviewed by our forensic system to retrain models and optimize verification accuracy.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-4">
                <p className="text-xs text-slate-500 leading-normal font-medium">
                  Our system learns from user feedback. If you believe this credibility index or visual analysis is incorrect, flag it below:
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFeedbackCorrect(true)}
                    className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition duration-150 cursor-pointer ${
                      feedbackCorrect === true
                        ? 'bg-green-50 border-green-300 text-green-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Analysis is Accurate</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFeedbackCorrect(false)}
                    className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition duration-150 cursor-pointer ${
                      feedbackCorrect === false
                        ? 'bg-red-50 border-red-300 text-red-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>Analysis is Incorrect</span>
                  </button>
                </div>

                {feedbackCorrect !== null && (
                  <div className="space-y-3 animate-fade-in">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase">
                        Provide context or notes (optional)
                      </label>
                      <textarea
                        value={userNotes}
                        onChange={(e) => setUserNotes(e.target.value)}
                        placeholder="E.g., This image is originally from a satirical post, or the vocal rhythm in the video is actually authentic..."
                        className="w-full h-24 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition duration-150"
                      />
                    </div>
                    
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition duration-150 cursor-pointer shadow-sm disabled:bg-slate-300"
                    >
                      {submitting ? 'Submitting Report...' : 'Submit Forensic Flag'}
                    </button>
                  </div>
                )}
                {submitStatus === 'error' && (
                  <p className="text-xs text-red-500 font-semibold">Failed to submit report. Please try again.</p>
                )}
              </form>
            )}
          </div>

        </div>

        {/* Right Column: Grounding Sources & Findings List (Takes 1 col) */}
        <div className="space-y-6">
          
          {/* Analyzed Media Preview (If image scan) */}
          {report.mediaUrl && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-black tracking-wider text-slate-800 uppercase border-b border-slate-100 pb-3 mb-4 flex items-center">
                <span className="w-1.5 h-4 bg-blue-600 mr-2 rounded-sm shrink-0" />
                <span>Forensic Image scan</span>
              </h3>
              <div className="relative rounded-xl overflow-hidden border border-slate-100 max-h-[250px] flex items-center justify-center bg-slate-50">
                <img
                  src={report.mediaUrl}
                  alt={title}
                  className="object-contain max-h-[240px] w-full"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-2 right-2 px-2.5 py-1 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-md text-[9px] font-mono font-bold text-slate-700 uppercase shadow-sm">
                  FORENSIC VISUAL
                </div>
              </div>
            </div>
          )}

          {/* Forensic Key Findings Checklist */}
          {analysisDetails?.findings && analysisDetails.findings.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-black tracking-wider text-slate-800 uppercase border-b border-slate-100 pb-3 flex items-center">
                <span className="w-1.5 h-4 bg-blue-600 mr-2 rounded-sm shrink-0" />
                <span>Key Forensic Signals</span>
              </h3>
              <ul className="space-y-3">
                {analysisDetails.findings.map((finding, idx) => (
                  <li key={idx} className="flex items-start space-x-2.5 text-xs text-slate-600 leading-relaxed font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    <span>{finding}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Grounding Fact Checking Sources */}
          {contentType === 'news' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-3 flex flex-col gap-1">
                <h3 className="text-sm font-black tracking-wider text-slate-800 uppercase flex items-center">
                  <span className="w-1.5 h-4 bg-blue-600 mr-2 rounded-sm shrink-0" />
                  <span>Sources Cross-Check</span>
                </h3>
                <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider ml-3.5">
                  Verified Real-Time Grounding
                </span>
              </div>

              {analysisDetails?.sources && analysisDetails.sources.length > 0 ? (
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {analysisDetails.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-200 rounded-xl group transition duration-150 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-700 group-hover:text-blue-600 transition truncate max-w-[180px]">
                          {src.title}
                        </p>
                        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-blue-600 shrink-0 mt-0.5 transition" />
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-1 font-mono">
                        {src.url}
                      </p>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-100">
                  <p className="text-xs text-slate-400 font-semibold">No external source matches found.</p>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                    The claims might not correspond to standard indexed events, indicating high suspicion or complete novelty.
                  </p>
                </div>
              )}

              {analysisDetails?.queries && analysisDetails.queries.length > 0 && (
                <div className="pt-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 ml-3.5">
                    Verification Searches Conducted:
                  </p>
                  <div className="flex flex-wrap gap-1.5 ml-3.5">
                    {analysisDetails.queries.map((q, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-slate-50 border border-slate-100 text-slate-500 text-[9px] rounded-md font-mono font-medium shadow-sm">
                        {q}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
