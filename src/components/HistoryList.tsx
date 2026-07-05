import { useState } from 'react';
import { Verification } from '../types.ts';
import { 
  AlertTriangle, 
  CheckCircle, 
  FileText, 
  Image as ImageIcon, 
  Search, 
  Trash2, 
  Video 
} from 'lucide-react';

interface HistoryListProps {
  history: Verification[];
  selectedId: number | null;
  onSelect: (v: Verification) => void;
}

export default function HistoryList({ history, selectedId, onSelect }: HistoryListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [contentTypeFilter, setContentTypeFilter] = useState<'all' | 'news' | 'image' | 'video'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'genuine' | 'suspicious' | 'manipulated' | 'fake'>('all');

  // Filter history
  const filteredHistory = history.filter((item) => {
    const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (item.content && item.content.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesType = contentTypeFilter === 'all' || item.contentType === contentTypeFilter;
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'genuine':
        return 'text-green-700 bg-green-50 border-green-200';
      case 'suspicious':
        return 'text-orange-700 bg-orange-50 border-orange-200';
      case 'manipulated':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'fake':
      default:
        return 'text-red-700 bg-red-50 border-red-200';
    }
  };

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case 'news':
        return <FileText className="w-3.5 h-3.5 text-blue-600" />;
      case 'image':
        return <ImageIcon className="w-3.5 h-3.5 text-blue-500" />;
      case 'video':
      default:
        return <Video className="w-3.5 h-3.5 text-blue-400" />;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col h-full overflow-hidden">
      
      {/* Search and Filters panel */}
      <div className="p-4 border-b border-slate-100 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search past scans..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition duration-150"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Content Type Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-wider">
              Type Filter
            </label>
            <select
              value={contentTypeFilter}
              onChange={(e) => setContentTypeFilter(e.target.value as any)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 focus:outline-none focus:border-blue-500 font-semibold"
            >
              <option value="all">All Media</option>
              <option value="news">📰 News Text</option>
              <option value="image">🖼️ Images</option>
              <option value="video">🎥 Videos</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-wider">
              Status Filter
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 focus:outline-none focus:border-blue-500 font-semibold"
            >
              <option value="all">All Scores</option>
              <option value="genuine">Genuine</option>
              <option value="suspicious">Suspicious</option>
              <option value="manipulated">Manipulated</option>
              <option value="fake">Fake</option>
            </select>
          </div>
        </div>
      </div>

      {/* History List items */}
      <div className="flex-1 overflow-y-auto max-h-[450px] lg:max-h-[600px] divide-y divide-slate-100">
        {filteredHistory.length > 0 ? (
          filteredHistory.map((item) => {
            const isSelected = selectedId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item)}
                className={`w-full text-left p-4 flex flex-col gap-2 transition duration-150 cursor-pointer ${
                  isSelected 
                    ? 'bg-blue-50/50 border-l-4 border-blue-600' 
                    : 'hover:bg-slate-50 border-l-4 border-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div className="flex items-center space-x-2 truncate">
                    {getContentTypeIcon(item.contentType)}
                    <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">
                      {item.contentType}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono font-medium shrink-0">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <p className={`text-xs font-bold truncate w-full transition ${isSelected ? 'text-blue-700' : 'text-slate-800'}`}>
                  {item.title}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 w-full">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getStatusColor(item.status)}`}>
                    {item.status}
                  </span>
                  <div className="flex items-center space-x-1">
                    <span className="text-[10px] text-slate-400 font-bold">Score:</span>
                    <span className={`text-[11px] font-black font-mono ${
                      item.score >= 80 ? 'text-green-600' : item.score >= 50 ? 'text-amber-600' : 'text-red-600'
                    }`}>
                      {item.score}%
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="p-8 text-center space-y-2">
            <p className="text-xs text-slate-400 font-bold">No matching scan history.</p>
            <p className="text-[10px] text-slate-500 font-medium">
              {history.length === 0 
                ? 'Your scans will be listed here after you sign in and run analysis.' 
                : 'Adjust search queries or filters.'}
            </p>
          </div>
        )}
      </div>

      {/* History Summary Footer */}
      <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
        <span className="text-[10px] text-slate-500 font-mono font-semibold">
          Total Persisted Scans: {history.length}
        </span>
      </div>

    </div>
  );
}
