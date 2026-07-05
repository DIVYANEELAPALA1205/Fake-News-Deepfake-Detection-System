import { useState, useEffect, useRef } from 'react';
import AuthBar from './components/AuthBar.tsx';
import ReportView from './components/ReportView.tsx';
import HistoryList from './components/HistoryList.tsx';
import { Verification } from './types.ts';
import { 
  ShieldCheck, 
  FileText, 
  Image as ImageIcon, 
  Video, 
  ArrowRight, 
  Upload, 
  Sparkles, 
  History, 
  FileSearch,
  CheckCircle,
  X,
  AlertCircle
} from 'lucide-react';

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [history, setHistory] = useState<Verification[]>([]);
  const [activeReport, setActiveReport] = useState<Verification | null>(null);
  
  // Scanner form states
  const [activeTab, setActiveTab] = useState<'text' | 'image' | 'video'>('text');
  const [textTitle, setTextTitle] = useState('');
  const [textContent, setTextContent] = useState('');
  
  // File upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Scanner Loading States
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState('');
  const [scanProgress, setScanProgress] = useState(0);
  const [scanError, setScanError] = useState<string | null>(null);

  // Mobile drawer state
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);

  // Load history when auth token changes
  useEffect(() => {
    if (authToken) {
      fetchHistory();
    } else {
      setHistory([]);
    }
  }, [authToken]);

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history', {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  // Drag-and-drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const processFile = (file: File) => {
    const isImg = file.type.startsWith('image/');
    const isVid = file.type.startsWith('video/');

    if (activeTab === 'image' && !isImg) {
      setScanError('Please select a valid image file.');
      return;
    }
    if (activeTab === 'video' && !isVid) {
      setScanError('Please select a valid video file.');
      return;
    }

    setScanError(null);
    setSelectedFile(file);

    // Create preview
    if (isImg) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFilePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Run forensic scanning process
  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanning(true);
    setScanProgress(5);
    setScanError(null);

    // Dynamic forensic scanning message loop
    const steps = [
      { p: 15, msg: 'Initializing secure deep-forensics sandbox...' },
      { p: 30, msg: activeTab === 'text' ? 'Tokenizing text syntax & checking bias models...' : 'Parsing pixel-level grids & analyzing temporal noise...' },
      { p: 55, msg: activeTab === 'text' ? 'Running claim-grounding queries against Google Search index...' : 'Evaluating facial metadata anomalies & voice timber cloned rhythms...' },
      { p: 75, msg: 'Cross-checking with reputable international directories...' },
      { p: 90, msg: 'Synthesizing final credibility score & writing summary report...' }
    ];

    let currentStepIdx = 0;
    const interval = setInterval(() => {
      if (currentStepIdx < steps.length) {
        setScanProgress(steps[currentStepIdx].p);
        setScanStep(steps[currentStepIdx].msg);
        currentStepIdx++;
      }
    }, 1200);

    try {
      let res;
      const headers: Record<string, string> = {};
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      if (activeTab === 'text') {
        if (!textContent.trim()) {
          throw new Error('Please enter some text content to scan.');
        }
        res = await fetch('/api/verify/text', {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: textContent,
            title: textTitle.trim() || undefined,
          }),
        });
      } else {
        if (!selectedFile) {
          throw new Error('Please select or upload a media file first.');
        }
        const formData = new FormData();
        formData.append('file', selectedFile);
        if (textTitle.trim()) {
          formData.append('title', textTitle.trim());
        }

        res = await fetch('/api/verify/media', {
          method: 'POST',
          headers,
          body: formData,
        });
      }

      clearInterval(interval);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'The forensic scan failed.');
      }

      const report: Verification = await res.json();
      setScanProgress(100);
      setScanStep('Forensic scan complete!');
      
      // Delay slightly for high-end feeling
      setTimeout(() => {
        setActiveReport(report);
        setScanning(false);
        // Clear scanner fields
        setTextContent('');
        setTextTitle('');
        clearSelectedFile();
        
        // Refresh history
        if (authToken) {
          fetchHistory();
        }
      }, 600);

    } catch (err: any) {
      clearInterval(interval);
      console.error(err);
      setScanError(err.message || 'Verification process encountered an unexpected issue.');
      setScanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between">
      
      {/* Main navigation header */}
      <header className="relative z-10 border-b border-slate-200 bg-white/90 backdrop-blur-md shadow-sm h-20 flex items-center">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center shadow-sm">
              <div className="w-5 h-5 border-2 border-white transform rotate-45"></div>
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-800 leading-none">
                VERITAS<span className="text-blue-600">AI</span>
              </h1>
              <p className="text-[9px] text-slate-400 font-black tracking-widest mt-1">
                DEEPFORENSIC SYSTEMS
              </p>
            </div>
          </div>

          {/* Authentication and Scan controls */}
          <div className="flex items-center space-x-3">
            <AuthBar onTokenChange={setAuthToken} />

            {/* Mobile History toggle */}
            {authToken && (
              <button
                onClick={() => setShowHistoryMobile(!showHistoryMobile)}
                className="lg:hidden flex items-center justify-center p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-sm transition"
                title="View History"
              >
                <History className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Primary Workspace Grid */}
      <main className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
          
          {/* Main Input Controls and Active scanning screen (Takes 3 columns) */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Loading Scanner Active Overlay */}
            {scanning && (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center shadow-sm relative overflow-hidden flex flex-col items-center justify-center min-h-[380px]">
                {/* Horizontal Sweeping Laser */}
                <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-[0_0_15px_#2563eb] animate-sweep" />
                
                <div className="space-y-6 max-w-md w-full">
                  <div className="relative">
                    {/* Pulsing ring */}
                    <div className="w-16 h-16 border-2 border-slate-100 border-t-blue-600 rounded-full animate-spin mx-auto" />
                    <Sparkles className="w-6 h-6 text-blue-600 absolute inset-0 m-auto animate-pulse" />
                  </div>

                  <div className="space-y-2">
                    <p className="text-slate-800 font-bold tracking-tight text-base">
                      Performing Forensic Analysis...
                    </p>
                    <p className="text-slate-500 font-mono text-xs h-8 leading-relaxed max-w-xs mx-auto font-semibold">
                      {scanStep}
                    </p>
                  </div>

                  {/* Progressive Bar */}
                  <div className="space-y-2">
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <div 
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${scanProgress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-bold font-mono">
                      <span>VERITAS_SCAN_ENGINE</span>
                      <span>{scanProgress}%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Main Interactive Scanning Form (Visible if not loading) */}
            {!scanning && !activeReport && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                
                {/* Scanner Interface Headers & Tab Selector */}
                <div className="border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-black tracking-wider text-slate-800 uppercase flex items-center space-x-1.5">
                      <FileSearch className="w-4 h-4 text-blue-600" />
                      <span>Veritas Scanning Deck</span>
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                      Select material type and upload files to trace integrity anomalies.
                    </p>
                  </div>

                  {/* Tabs */}
                  <div className="flex bg-slate-100 border border-slate-200/50 rounded-xl p-1 self-start sm:self-auto">
                    <button
                      onClick={() => { setActiveTab('text'); clearSelectedFile(); }}
                      className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeTab === 'text'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>News Text</span>
                    </button>
                    <button
                      onClick={() => { setActiveTab('image'); clearSelectedFile(); }}
                      className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeTab === 'image'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Image Forensic</span>
                    </button>
                    <button
                      onClick={() => { setActiveTab('video'); clearSelectedFile(); }}
                      className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activeTab === 'video'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Video Deepfake</span>
                    </button>
                  </div>
                </div>

                {/* Form Input Deck */}
                <form onSubmit={handleScanSubmit} className="p-5 sm:p-6 space-y-5">
                  {scanError && (
                    <div className="flex items-start space-x-2 p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{scanError}</span>
                    </div>
                  )}

                  {/* Document Title (Optional) */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Target Label / Title (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder={activeTab === 'text' ? "E.g., Article on energy claims" : "E.g., Facial verification scan"}
                      value={textTitle}
                      onChange={(e) => setTextTitle(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition duration-150"
                    />
                  </div>

                  {/* Tab-Specific Content Inputs */}
                  {activeTab === 'text' ? (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Copy & Paste News Content (Factual claim text)
                      </label>
                      <textarea
                        value={textContent}
                        onChange={(e) => setTextContent(e.target.value)}
                        placeholder="Paste news text, political quotes, or online claims here. The system will leverage Google Search grounding to index claims against credible directories..."
                        required
                        className="w-full h-48 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition duration-150 leading-relaxed font-sans"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Upload media for Forensic analysis
                      </label>
                      
                      {selectedFile ? (
                        /* Selected File Preview state */
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center space-y-3 relative shadow-sm">
                          <button
                            type="button"
                            onClick={clearSelectedFile}
                            className="absolute top-2 right-2 p-1 bg-white border border-slate-200 text-slate-400 hover:text-slate-800 rounded-full transition shadow-sm cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>

                          {filePreview ? (
                            <img
                              src={filePreview}
                              alt="Preview"
                              className="max-h-[160px] object-contain rounded-xl border border-slate-200"
                            />
                          ) : (
                            <div className="w-16 h-16 bg-white rounded-full border border-slate-200 flex items-center justify-center shadow-sm">
                              {activeTab === 'image' ? (
                                <ImageIcon className="w-7 h-7 text-blue-500 animate-pulse" />
                              ) : (
                                <Video className="w-7 h-7 text-blue-500 animate-pulse" />
                              )}
                            </div>
                          )}

                          <div className="text-center">
                            <p className="text-xs font-bold text-slate-700">
                              {selectedFile.name}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono font-bold mt-0.5">
                              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • {selectedFile.type}
                            </p>
                          </div>
                        </div>
                      ) : (
                        /* Empty Dropzone state */
                        <div
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition duration-150 flex flex-col items-center justify-center space-y-3 min-h-[180px] ${
                            dragOver
                              ? 'border-blue-500 bg-blue-50/40'
                              : 'border-slate-200 bg-slate-50/50 hover:border-blue-500 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            onChange={handleFileChange}
                            accept={activeTab === 'image' ? 'image/*' : 'video/*'}
                            className="hidden"
                          />
                          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-slate-200 text-slate-400 shadow-sm">
                            <Upload className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-700">
                              Click to browse or drag & drop file
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed max-w-xs mx-auto font-medium">
                              {activeTab === 'image' 
                                ? 'Supports PNG, JPEG, WebP. Visual analysis is executed server-side via AI.' 
                                : 'Supports MP4, WebM. Frame anomalies and voice clones are traced.'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Submission Trigger Button */}
                  <button
                    type="submit"
                    className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition duration-150 flex items-center justify-center space-x-2 shadow-lg shadow-slate-900/10 cursor-pointer"
                  >
                    <span>Execute Veritas Verification Scan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                </form>
              </div>
            )}

            {/* Active Report Screen */}
            {!scanning && activeReport && (
              <div className="space-y-4">
                
                {/* Back to scanner command block */}
                <button
                  onClick={() => setActiveReport(null)}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold shadow-sm transition cursor-pointer animate-fade-in"
                >
                  <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                  <span>Scan new content</span>
                </button>

                {/* Hydrated Report Details view */}
                <ReportView 
                  report={activeReport} 
                  authToken={authToken} 
                  onFeedbackSubmitted={fetchHistory}
                />
              </div>
            )}

          </div>

          {/* Sidebar Area: Past Scans history list (Visible on large screens, or mobile if toggled) */}
          <div className={`col-span-1 space-y-5 ${showHistoryMobile ? 'fixed inset-0 z-50 bg-white p-6 overflow-y-auto lg:relative lg:inset-auto lg:bg-transparent lg:p-0' : 'hidden lg:block'}`}>
            
            {/* Mobile close button */}
            {showHistoryMobile && (
              <div className="flex justify-between items-center mb-6 lg:hidden">
                <span className="text-sm font-black tracking-wider text-slate-800 uppercase">
                  Scan Directory
                </span>
                <button
                  onClick={() => setShowHistoryMobile(false)}
                  className="p-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Header label */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-[11px] font-black tracking-wider text-slate-700 uppercase flex items-center space-x-1.5">
                <History className="w-3.5 h-3.5 text-blue-600" />
                <span>Verification Archive</span>
              </span>
              {authToken && (
                <span className="text-[10px] font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                  SECURE SQL
                </span>
              )}
            </div>

            {/* If not logged in, show CTA */}
            {!authToken ? (
              <div className="bg-blue-600 text-white rounded-2xl p-6 shadow-md shadow-blue-100 flex flex-col justify-between text-left relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full transform translate-x-8 -translate-y-8 pointer-events-none" />
                <div className="relative z-10 space-y-4">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-wider mb-1">Persistent Scan Logs</h4>
                    <p className="text-[11px] opacity-80 leading-normal font-medium">
                      Sign in using Google to enable fully durable, server-authenticated PostgreSQL history logs of your verifications.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const btn = document.getElementById('btn-signin');
                      if (btn) btn.click();
                    }}
                    className="w-full py-2.5 bg-white text-blue-600 rounded-xl text-xs font-bold transition hover:bg-blue-50 cursor-pointer text-center block shadow-sm"
                  >
                    Sign In Securely
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full">
                <HistoryList
                  history={history}
                  selectedId={activeReport?.id || null}
                  onSelect={(v) => {
                    setActiveReport(v);
                    setShowHistoryMobile(false); // Close on selection for mobile
                  }}
                />
              </div>
            )}

          </div>

        </div>
      </main>

      {/* Veritas Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-[10px] text-slate-400 font-mono tracking-widest uppercase mt-16">
        <p className="font-semibold">VERITAS AI FORENSIC SYSTEM • POWERED BY GOOGLE GEMINI 2.5 & CLOUD SQL</p>
        <p className="mt-1 text-slate-300 font-bold">SECURE, REAL-TIME CROSS-CHECKGROUNDING ENGINE</p>
      </footer>

    </div>
  );
}
