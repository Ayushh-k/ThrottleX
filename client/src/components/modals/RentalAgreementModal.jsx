import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Printer,
  Share2,
  CheckCircle2,
  FileText,
  ShieldCheck,
  User,
  Bike as BikeIcon,
  AlertTriangle,
  PenTool,
  RotateCcw,
  Copy,
  Check
} from 'lucide-react';
import { api } from '../../services/api';
import { formatINR, formatDateTime, formatDate, formatKm } from '../../utils/formatters';

// Simple HTML5 Canvas Signature Pad Component (accurate touch scaling)
function SignaturePad({ label, signatureData, onSave, onClear, disabled = false }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ea580c'; // Brand orange stroke

    if (signatureData) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = signatureData;
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [signatureData]);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX) ?? 0;
    const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY) ?? 0;
    const scaleX = rect.width ? canvas.width / rect.width : 1;
    const scaleY = rect.height ? canvas.height / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawn(true);
  };

  const draw = (e) => {
    if (!isDrawing || disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (onSave && hasDrawn) {
      onSave(canvas.toDataURL());
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    if (onClear) onClear();
  };

  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 min-w-0 truncate print:text-black">
          <PenTool className="w-3.5 h-3.5 text-brand-orange shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        {!disabled && (
          <button
            type="button"
            data-no-liquid="true"
            onClick={clearCanvas}
            className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 shrink-0 print:hidden"
          >
            <RotateCcw className="w-3 h-3" /> Clear
          </button>
        )}
      </div>
      <div className="border border-slate-300 dark:border-white/15 rounded-xl bg-slate-50 dark:bg-slate-950/70 overflow-hidden relative print:bg-white print:border-gray-400">
        <canvas
          ref={canvasRef}
          width={320}
          height={110}
          data-no-sheet-drag="true"
          className={`w-full h-24 touch-none cursor-crosshair block ${disabled ? 'cursor-not-allowed opacity-80' : ''}`}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        {!signatureData && !hasDrawn && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 dark:text-slate-500 text-xs italic">
            Draw digital signature here
          </div>
        )}
      </div>
    </div>
  );
}

export default function RentalAgreementModal({ isOpen, onClose, rentalId, onAgreementUpdated }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingSignatures, setSavingSignatures] = useState(false);
  const [customerSig, setCustomerSig] = useState('');
  const [guarantorSig, setGuarantorSig] = useState('');
  const [repSig, setRepSig] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && rentalId) {
      loadAgreement();
    }
  }, [isOpen, rentalId]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const loadAgreement = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.getRentalAgreement(rentalId);
      setData(res);
      setCustomerSig(res.handoverInspection?.customerSignature || '');
      setGuarantorSig(res.handoverInspection?.guarantorSignature || '');
      setRepSig(res.handoverInspection?.representativeSignature || '');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to load rental agreement.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSignatures = async () => {
    try {
      setSavingSignatures(true);
      await api.recordHandoverInspection(rentalId, {
        customerSignature: customerSig,
        guarantorSignature: guarantorSig,
        representativeSignature: repSig,
        checklist: data?.handoverInspection?.checklist || {},
        fuelLevel: data?.handoverInspection?.fuelLevel || 'Full',
        odometer: data?.rental?.startOdometer || 0
      });
      if (onAgreementUpdated) onAgreementUpdated();
      alert('Digital signatures successfully recorded in agreement!');
    } catch (err) {
      alert(err.message || 'Error saving signatures.');
    } finally {
      setSavingSignatures(false);
    }
  };

  const handlePrint = () => {
    try {
      window.print();
    } catch (e) {
      console.warn('Print not supported in current environment', e);
    }
  };

  const handleCopySummary = () => {
    if (!data?.summaryText) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(data.summaryText);
      }
    } catch (e) {
      console.warn('Clipboard write error', e);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const r = data?.rental || {};
  const b = data?.bike || {};
  const c = data?.customer || {};
  const g = data?.guarantor || c.guarantor || {};
  const handover = data?.handoverInspection || {};
  const checklist = handover.checklist || {};
  const agreementBadge = data?.agreementNumber || (r.rentalNumber ? `TX-AGR-${r.rentalNumber}` : 'DRAFT');

  const checklistItems = [
    { key: 'headlight', label: 'Headlight (High/Low)' },
    { key: 'tailLight', label: 'Tail Light & Brake' },
    { key: 'leftIndicator', label: 'Left Indicator' },
    { key: 'rightIndicator', label: 'Right Indicator' },
    { key: 'leftMirror', label: 'Left Mirror' },
    { key: 'rightMirror', label: 'Right Mirror' },
    { key: 'horn', label: 'Horn' },
    { key: 'frontBrake', label: 'Front Brake' },
    { key: 'rearBrake', label: 'Rear Brake' },
    { key: 'clutch', label: 'Clutch Action' },
    { key: 'accelerator', label: 'Accelerator' },
    { key: 'speedometer', label: 'Speedometer/Odo' },
    { key: 'fuelTank', label: 'Fuel Tank Intact' },
    { key: 'seat', label: 'Seat & Lock' },
    { key: 'tyres', label: 'Tyre Tread & Air' },
    { key: 'wheelsAlloy', label: 'Wheels / Alloy' },
    { key: 'chain', label: 'Chain Drive' },
    { key: 'silencer', label: 'Silencer Exhaust' },
    { key: 'numberPlate', label: 'Number Plate' },
    { key: 'engineRunsProperly', label: 'Engine Smooth Start' },
    { key: 'keyReceived', label: 'Ignition Key' },
    { key: 'documentsReceived', label: 'RC & Insurance Copy' },
    { key: 'noUnrecordedDamage', label: 'Pre-Existing Checked' },
    { key: 'photosTaken', label: 'Handover Walkaround' }
  ];

  const modalContent = (
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/40 dark:bg-black/70 backdrop-blur-md animate-modal-backdrop overflow-hidden print:static print:inset-auto print:bg-white print:p-0 print:block"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rental Agreement & Inspection Form"
        className="relative w-full max-w-4xl bg-white dark:bg-[#11151b] text-slate-900 dark:text-slate-100 border border-slate-200/90 dark:border-white/10 rounded-t-3xl sm:rounded-[24px] shadow-2xl overflow-hidden flex flex-col max-h-[93dvh] sm:max-h-[90vh] animate-mac-modal print:max-h-none print:rounded-none print:border-0 print:shadow-none print:bg-white print:text-black"
      >
        {/* Mobile Drag Handle */}
        <div
          data-sheet-handle="true"
          className="sm:hidden print:hidden flex justify-center pt-2.5 pb-1.5 bg-slate-50/90 dark:bg-white/[0.03] shrink-0 touch-none"
        >
          <div className="w-11 h-1.5 rounded-full bg-slate-300 dark:bg-white/25" />
        </div>

        {/* Modal Top Control Bar (Hidden when printing) */}
        <div className="print:hidden border-b border-slate-200 dark:border-white/10 bg-slate-50/95 dark:bg-white/[0.03] px-4 py-3 sm:px-6 sm:py-3.5 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
            {/* Row 1: Icon + Title + Close Button (mobile) */}
            <div className="flex items-start sm:items-center justify-between gap-3 min-w-0 flex-1">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-brand-orange/15 border border-brand-orange/30 flex items-center justify-center text-brand-orange shrink-0">
                  <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-display leading-tight">
                      Rental Agreement
                    </h3>
                    <span className="text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full bg-brand-orange/15 text-brand-orange border border-brand-orange/25 font-mono font-bold whitespace-nowrap shrink-0">
                      {agreementBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    Official THROTTLEX Verified Contract & Inspection Form
                  </p>
                </div>
              </div>

              {/* Mobile Close Button pinned top-right */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="sm:hidden w-9 h-9 shrink-0 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-300/80 dark:hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Row 2 (mobile) / Right Side (desktop): Action Controls */}
            <div className="flex items-center gap-2 overflow-x-auto cb-noscroll shrink-0 pb-0.5 sm:pb-0">
              {data?.whatsappUrl && (
                <a
                  href={data.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 !text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" /> WhatsApp
                </a>
              )}

              <button
                type="button"
                onClick={handleCopySummary}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all"
                title="Copy verified summary"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="px-3 py-1.5 rounded-xl bg-brand-orange hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all shadow-sm"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" /> Print / PDF
              </button>

              {/* Desktop Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="hidden sm:inline-flex w-9 h-9 shrink-0 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-300/80 dark:hover:bg-white/20 items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Printable Agreement Document Canvas */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-8 pb-8 space-y-5 sm:space-y-6 bg-white dark:bg-[#11151b] text-slate-800 dark:text-slate-200 print:text-black print:bg-white print:p-4 print:overflow-visible">
          {loading ? (
            <div className="py-20 text-center text-slate-500 dark:text-slate-400 space-y-2.5">
              <div className="w-8 h-8 border-2 border-brand-orange border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-medium">Generating verified rental contract...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 text-xs font-medium">
              {error}
            </div>
          ) : (
            <div className="space-y-5 sm:space-y-6 print:space-y-4 max-w-3xl mx-auto">
              {/* Document Letterhead */}
              <div className="border-b-2 border-brand-orange/40 pb-4 print:border-black">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xl sm:text-2xl font-black tracking-widest text-slate-900 dark:text-white print:text-black font-display">
                        THROTTLEX
                      </span>
                      <span className="text-[10px] sm:text-[11px] px-2 py-0.5 rounded font-mono font-bold bg-brand-orange/15 text-brand-orange border border-brand-orange/25 whitespace-nowrap print:border print:border-black print:text-black print:bg-transparent">
                        VERIFIED RENTAL
                      </span>
                    </div>
                    <p className="text-[11px] tracking-wider text-brand-orange font-bold font-mono uppercase mt-1 print:text-black">
                      OWN THE ROAD.
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 print:text-gray-700 mt-1">
                      Official Motorcycle Rental Agreement & Technical Handover Form
                    </p>
                  </div>

                  <div className="text-left sm:text-right text-xs space-y-1 bg-slate-50 dark:bg-white/[0.04] sm:bg-transparent sm:dark:bg-transparent p-2.5 sm:p-0 rounded-xl border border-slate-200 dark:border-white/10 sm:border-0 shrink-0">
                    <p className="font-mono font-bold text-slate-900 dark:text-white print:text-black whitespace-nowrap">
                      Agreement No: <span className="text-brand-orange print:text-black">{data?.agreementNumber}</span>
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 print:text-gray-700">
                      Booking Ref: <strong className="text-slate-900 dark:text-white print:text-black">#{r.rentalNumber}</strong>
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 print:text-gray-700">
                      Date of Issue: <strong className="text-slate-900 dark:text-white print:text-black">{formatDate(r.startDate || new Date())}</strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* SECTION 1: CUSTOMER DETAILS (HIRER) */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-orange border-b border-slate-200 dark:border-white/10 pb-1.5 print:border-gray-300 print:text-black">
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>1. Primary Customer / Hirer Details</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-white/[0.04] p-3.5 rounded-xl border border-slate-200 dark:border-white/10 print:bg-gray-50 print:border-gray-300 print:text-black">
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Full Name</span>
                    <strong className="text-slate-900 dark:text-white print:text-black text-sm break-words">{c.name || 'N/A'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Contact Phone</span>
                    <strong className="text-slate-900 dark:text-white print:text-black break-words">{c.phone || 'N/A'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Driving Licence (DL)</span>
                    <strong className="text-brand-orange print:text-black font-mono break-all">{c.dlNumber || 'Verified On File'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Aadhaar / National ID</span>
                    <strong className="text-slate-900 dark:text-white print:text-black font-mono break-all">{c.idProofNumber || c.aadhaarNumber || 'Verified On File'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Father&apos;s Name</span>
                    <span className="text-slate-800 dark:text-slate-200 print:text-black break-words">{c.fatherName || 'On Record'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Alternate Contact</span>
                    <span className="text-slate-800 dark:text-slate-200 print:text-black break-words">{c.altPhone || c.emergencyContact || 'N/A'}</span>
                  </div>
                  <div className="min-w-0 col-span-2">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Current Address</span>
                    <span className="text-slate-800 dark:text-slate-200 print:text-black break-words block">{c.currentAddress || c.address || 'Local Residence'}</span>
                  </div>
                </div>
              </div>

              {/* SECTION 2: GUARANTOR / SECOND PERSON */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-orange border-b border-slate-200 dark:border-white/10 pb-1.5 print:border-gray-300 print:text-black">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>2. Guarantor / Reference Contact</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-white/[0.04] p-3.5 rounded-xl border border-slate-200 dark:border-white/10 print:bg-gray-50 print:border-gray-300 print:text-black">
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Guarantor Name</span>
                    <strong className="text-slate-900 dark:text-white print:text-black break-words">{g.name || 'Primary Reference'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Relationship</span>
                    <span className="text-slate-800 dark:text-slate-200 print:text-black break-words">{g.relation || 'Parent / Relative / Friend'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Contact Phone</span>
                    <strong className="text-slate-900 dark:text-white print:text-black break-words">{g.phone || c.emergencyContact || 'N/A'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">ID / Aadhaar No</span>
                    <span className="text-slate-800 dark:text-slate-200 print:text-black font-mono break-all">{g.idProofNumber || g.dlNumber || 'On Record'}</span>
                  </div>
                </div>
              </div>

              {/* SECTION 3: MOTORCYCLE & TARIFF PARTICULARS */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-orange border-b border-slate-200 dark:border-white/10 pb-1.5 print:border-gray-300 print:text-black">
                  <BikeIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>3. Motorcycle & Rental Tariff Particulars</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 dark:bg-white/[0.04] p-3.5 rounded-xl border border-slate-200 dark:border-white/10 print:bg-gray-50 print:border-gray-300 print:text-black">
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Motorcycle</span>
                    <strong className="text-slate-900 dark:text-white print:text-black text-sm break-words">{b.name || 'Motorcycle'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Registration No</span>
                    <strong className="text-brand-orange print:text-black font-mono text-sm break-all">{b.registrationNumber || 'N/A'}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Start Date & Time</span>
                    <span className="text-slate-800 dark:text-slate-200 print:text-black break-words">{formatDateTime(r.startDate)}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Expected Return</span>
                    <span className="text-slate-800 dark:text-slate-200 print:text-black break-words">{formatDateTime(r.expectedEndDate)}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Duration & Plan</span>
                    <strong className="text-slate-900 dark:text-white print:text-black break-words">
                      {r.rentalType === 'hourly' ? `${r.totalHours} Hours (Hourly)` : `${r.totalDays} Days (Day-Wise)`}
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Tariff Rate</span>
                    <strong className="text-slate-900 dark:text-white print:text-black break-words">
                      {r.rentalType === 'hourly' ? `${formatINR(r.hourlyRate)}/hr` : `${formatINR(r.dailyRate)}/day`}
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Start Odometer</span>
                    <strong className="text-slate-900 dark:text-white print:text-black font-mono">{formatKm(r.startOdometer || b.currentOdometer || 0)}</strong>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Handover Fuel</span>
                    <strong className="text-emerald-700 dark:text-emerald-400 print:text-black">{handover.fuelLevel || 'Full Tank'}</strong>
                  </div>
                </div>

                {/* Tariff Financial Summary (2x2 on mobile, 4-col on desktop) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs p-3 rounded-xl bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 print:bg-gray-100 print:border-gray-300">
                  <div className="min-w-0 p-1">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Total Rental</span>
                    <strong className="text-slate-900 dark:text-white print:text-black text-sm sm:text-base font-mono">{formatINR(r.totalAmount)}</strong>
                  </div>
                  <div className="min-w-0 p-1">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Advance Paid</span>
                    <strong className="text-emerald-700 dark:text-emerald-400 print:text-black text-sm sm:text-base font-mono">{formatINR(r.amountPaid)}</strong>
                  </div>
                  <div className="min-w-0 p-1">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Security Deposit</span>
                    <strong className="text-amber-700 dark:text-amber-400 print:text-black text-sm sm:text-base font-mono">{formatINR(r.securityDeposit)}</strong>
                  </div>
                  <div className="min-w-0 p-1">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase block">Remaining Balance</span>
                    <strong className="text-brand-orange print:text-black text-sm sm:text-base font-mono">{formatINR(r.remainingAmount)}</strong>
                  </div>
                </div>
              </div>

              {/* SECTION 4: 24-POINT PRE-RIDE CHECKLIST */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs font-bold uppercase tracking-wider text-brand-orange border-b border-slate-200 dark:border-white/10 pb-1.5 print:border-gray-300 print:text-black">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>4. 24-Point Technical Handover Checklist</span>
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal normal-case">
                    Pre-Ride Inspection Sign-Off
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] bg-slate-50 dark:bg-white/[0.04] p-3 rounded-xl border border-slate-200 dark:border-white/10 print:bg-white print:border-gray-300">
                  {checklistItems.map((item) => {
                    const isPassed = checklist[item.key] !== false;
                    return (
                      <div
                        key={item.key}
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5 print:bg-transparent print:border-0 min-w-0"
                      >
                        <span
                          className={`w-4 h-4 shrink-0 rounded flex items-center justify-center text-[10px] font-bold ${
                            isPassed ? 'text-emerald-700 dark:text-emerald-400 print:text-black' : 'text-rose-700 dark:text-rose-400 print:text-red-600'
                          }`}
                        >
                          {isPassed ? '✓' : '✗'}
                        </span>
                        <span className="text-slate-700 dark:text-slate-300 print:text-black leading-tight break-words min-w-0">
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {handover.existingDamage && handover.existingDamage !== 'None' && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 print:text-black italic px-2">
                    * Pre-existing notes: {handover.existingDamage}
                  </p>
                )}
              </div>

              {/* SECTION 5: CUSTOMER DECLARATION & TERMS */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-orange border-b border-slate-200 dark:border-white/10 pb-1.5 print:border-gray-300 print:text-black">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>5. Standard Rental Terms & Hirer Declarations</span>
                </div>
                <div className="space-y-2 text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 print:text-black leading-relaxed bg-slate-50 dark:bg-white/[0.04] p-3.5 rounded-xl border border-slate-200 dark:border-white/10 print:bg-transparent print:p-0 print:border-0">
                  {(data?.agreedTerms || []).map((t) => (
                    <div key={t.number} className="break-words">
                      <strong className="text-slate-900 dark:text-white print:text-black font-semibold">
                        {t.number}. {t.title}:
                      </strong>{' '}
                      <span className="text-slate-600 dark:text-slate-400 print:text-gray-800">{t.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION 6: SIGNATURES & CLEARANCE */}
              <div className="pt-3 border-t-2 border-slate-200 dark:border-white/15 print:border-black space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white print:text-black">
                  <span>6. Execution & Digital Sign-Off</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal normal-case">
                    All parties acknowledge binding terms
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="min-w-0">
                    <SignaturePad
                      label="Primary Hirer Signature"
                      signatureData={customerSig}
                      onSave={(dataUrl) => setCustomerSig(dataUrl)}
                      onClear={() => setCustomerSig('')}
                    />
                    <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 text-center truncate">
                      Name: <strong className="text-slate-900 dark:text-slate-200 print:text-black">{c.name || 'Hirer'}</strong>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <SignaturePad
                      label="Guarantor / Reference"
                      signatureData={guarantorSig}
                      onSave={(dataUrl) => setGuarantorSig(dataUrl)}
                      onClear={() => setGuarantorSig('')}
                    />
                    <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 text-center truncate">
                      Name: <strong className="text-slate-900 dark:text-slate-200 print:text-black">{g.name || 'Guarantor'}</strong>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <SignaturePad
                      label="THROTTLEX Representative"
                      signatureData={repSig}
                      onSave={(dataUrl) => setRepSig(dataUrl)}
                      onClear={() => setRepSig('')}
                    />
                    <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 text-center truncate">
                      Executive: <strong className="text-slate-900 dark:text-slate-200 print:text-black">THROTTLEX Operations</strong>
                    </div>
                  </div>
                </div>

                {/* Save Signatures Action Button (Hidden on Print) */}
                <div className="print:hidden flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleSaveSignatures}
                    disabled={savingSignatures}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm disabled:opacity-50"
                  >
                    <PenTool className="w-3.5 h-3.5 shrink-0" />
                    {savingSignatures ? 'Saving Signatures...' : 'Save Signatures to Contract'}
                  </button>
                </div>
              </div>

              {/* Bottom Print Footer */}
              <div className="pt-4 border-t border-slate-200 dark:border-white/10 text-center text-[10px] text-slate-500 dark:text-slate-400 print:text-gray-500 break-words">
                THROTTLEX Rental Business Manager • Verifiable Agreement Ref: {data?.agreementNumber} • Helpline: +91 99999 99999
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
