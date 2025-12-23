import { Share2, Download, FileText, Mail, Link2, Check } from 'lucide-react';
import { useState } from 'react';

interface ShareExportProps {
  onPrint: () => void;
  onExportPDF?: () => void;
  onExportExcel?: () => void;
  onExportCSV?: () => void;
  data?: any;
  filename?: string;
  shareUrl?: string;
  shareTitle?: string;
  shareText?: string;
}

export default function ShareExport({
  onPrint,
  onExportPDF,
  onExportExcel,
  onExportCSV,
  shareUrl,
  shareTitle,
  shareText,
}: ShareExportProps) {
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    const url = shareUrl || window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle || 'Sales Management',
          text: shareText || 'Check out this report',
          url: shareUrl || window.location.href,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Error sharing:', err);
        }
      }
    }
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(shareTitle || 'Sales Report');
    const body = encodeURIComponent(
      `${shareText || 'Please review this report'}\n\n${shareUrl || window.location.href}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      `${shareText || shareTitle || 'Sales Report'}\n${shareUrl || window.location.href}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={onPrint}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        title="Print"
      >
        <FileText className="w-4 h-4" />
        Print
      </button>

      <div className="relative">
        <button
          onClick={() => setShowShareMenu(!showShareMenu)}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          title="Share"
        >
          <Share2 className="w-4 h-4" />
          Share
        </button>

        {showShareMenu && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowShareMenu(false)}
            />
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-lg shadow-xl border border-slate-200 z-20 overflow-hidden">
              {'share' in navigator && (
                <button
                  onClick={() => {
                    handleNativeShare();
                    setShowShareMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-left"
                >
                  <Share2 className="w-4 h-4 text-slate-600" />
                  <span className="text-sm text-slate-700">Share via...</span>
                </button>
              )}

              <button
                onClick={() => {
                  handleCopyLink();
                  setTimeout(() => setShowShareMenu(false), 1500);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-left"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">Link copied!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 text-slate-600" />
                    <span className="text-sm text-slate-700">Copy link</span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  handleEmailShare();
                  setShowShareMenu(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-left"
              >
                <Mail className="w-4 h-4 text-slate-600" />
                <span className="text-sm text-slate-700">Share via Email</span>
              </button>

              <button
                onClick={() => {
                  handleWhatsAppShare();
                  setShowShareMenu(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-left"
              >
                <svg className="w-4 h-4 text-green-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                </svg>
                <span className="text-sm text-slate-700">Share via WhatsApp</span>
              </button>

              <div className="border-t border-slate-200 mt-1 pt-1">
                {onExportPDF && (
                  <button
                    onClick={() => {
                      onExportPDF();
                      setShowShareMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-left"
                  >
                    <Download className="w-4 h-4 text-slate-600" />
                    <span className="text-sm text-slate-700">Export as PDF</span>
                  </button>
                )}

                {onExportExcel && (
                  <button
                    onClick={() => {
                      onExportExcel();
                      setShowShareMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-left"
                  >
                    <Download className="w-4 h-4 text-slate-600" />
                    <span className="text-sm text-slate-700">Export as Excel</span>
                  </button>
                )}

                {onExportCSV && (
                  <button
                    onClick={() => {
                      onExportCSV();
                      setShowShareMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-left"
                  >
                    <Download className="w-4 h-4 text-slate-600" />
                    <span className="text-sm text-slate-700">Export as CSV</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
