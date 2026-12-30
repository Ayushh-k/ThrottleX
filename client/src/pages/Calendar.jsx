import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, Bike, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { formatINR, formatDate } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';

export default function RentalCalendar({ onNavigate, refreshKey }) {
  const [rentals, setRentals] = useState([]);
  const [bikes, setBikes] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = React.useRef(false);

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const loadData = async () => {
    try {
      if (!hasLoadedRef.current) setLoading(true);
      const [rRes, bRes] = await Promise.all([api.getRentals(), api.getBikes()]);
      setRentals(rRes.rentals || []);
      setBikes(bRes.bikes || []);
    } catch (e) {
      console.error(e);
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
    }
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-white">Rental Calendar</h1>
          <p className="text-xs text-slate-400">
            Interactive visual schedule of bike allocations, active trips, and returns
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            className="p-2 rounded-xl bg-brand-card border border-brand-border text-slate-300 hover:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-bold text-sm text-white px-3 min-w-[140px] text-center font-display">
            {monthNames[month]} {year}
          </span>
          <button
            onClick={nextMonth}
            className="p-2 rounded-xl bg-brand-card border border-brand-border text-slate-300 hover:text-white"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid (scrolls cleanly inside card on small screens) */}
      <div className="p-3 sm:p-5 rounded-2xl bg-brand-card border border-brand-border min-w-0 max-w-full overflow-hidden">
        <div className="overflow-x-auto -mx-1 px-1 pb-1">
          <div className="min-w-[640px]">
            {/* Days of week */}
            <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {/* Calendar Day Cells */}
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: firstDayIndex }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[96px] p-2 rounded-xl bg-brand-surface/30 opacity-30" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const cellDate = new Date(year, month, dayNum);
                const isToday =
                  new Date().toDateString() === cellDate.toDateString();

                const dayRentals = rentals.filter((r) => {
                  if (r.status === 'cancelled') return false;
                  const start = new Date(r.startDate);
                  const end = new Date(r.expectedEndDate);
                  start.setHours(0, 0, 0, 0);
                  end.setHours(23, 59, 59, 999);
                  return cellDate >= start && cellDate <= end;
                });

                return (
                  <div
                    key={`day-${dayNum}`}
                    className={`min-h-[96px] p-2 rounded-xl border flex flex-col justify-between transition-colors ${
                      isToday
                        ? 'border-brand-orange bg-brand-orange/5'
                        : 'border-brand-border/60 bg-brand-surface/50 hover:border-brand-border'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-semibold font-mono ${
                          isToday
                            ? 'w-6 h-6 rounded-full bg-brand-orange text-white flex items-center justify-center'
                            : 'text-slate-300'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {dayRentals.length > 0 && (
                        <span className="text-[10px] font-medium text-brand-orange truncate">
                          {dayRentals.length} booked
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 mt-1 flex-1 overflow-y-auto max-h-20">
                      {dayRentals.map((r) => (
                        <div
                          key={r._id}
                          onClick={() => onNavigate('rental-detail', r._id)}
                          className={`p-1 rounded-md bg-brand-card text-[10px] cursor-pointer transition-colors border ${
                            r.rentalType === 'hourly'
                              ? 'border-brand-border hover:border-sky-500/50'
                              : 'border-brand-border/80 hover:border-brand-orange/60'
                          }`}
                        >
                          <p className="font-semibold text-white truncate leading-tight flex items-center gap-1">
                            {r.rentalType === 'hourly' && <Clock className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                            <span className="truncate">{r.bike?.name?.split(' ')[2] || r.bike?.name}</span>
                          </p>
                          <p className="text-[9px] text-slate-400 truncate">
                            {r.customer?.name}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <p className="sm:hidden text-[10px] text-slate-500 text-center mt-2">
          Swipe horizontally to view all days
        </p>
      </div>
    </div>
  );
}
