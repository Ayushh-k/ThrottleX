import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Eye, EyeOff, Loader2, Trash2, User, X, CheckCircle2, AlertCircle, Phone, Mail, Shield } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

/** Resize & compress any picked image into a crisp 256x256 JPEG data URL (lightweight for MongoDB Atlas) */
function compressAvatarImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const SIZE = 256;
        const canvas = document.createElement('canvas');
        canvas.width = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext('2d');

        // Center-crop square
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);

        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function EditProfileModal({ isOpen, onClose, autoOpenPicker = false }) {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isOpen && user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setAvatar(user.avatar || '');
      setPassword('');
      setError('');
      setSuccess('');
      if (autoOpenPicker) {
        setTimeout(() => {
          fileInputRef.current?.click();
        }, 180);
      }
    }
  }, [isOpen, user, autoOpenPicker]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    try {
      setError('');
      const compressed = await compressAvatarImage(file);
      setAvatar(compressed);
    } catch (err) {
      setError(err.message || 'Failed to process image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Name cannot be empty.');
      return;
    }
    if (password && password.trim().length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        avatar
      };
      if (password.trim()) {
        payload.password = password.trim();
      }
      const res = await api.updateProfile(payload);
      if (res?.user) {
        updateUser({
          ...user,
          ...res.user
        });
      }
      setSuccess('Profile updated successfully!');
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(err.message || 'Error updating profile.');
    } finally {
      setSaving(false);
    }
  };

  const fallbackAvatar =
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80';

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm animate-modal-backdrop">
      <div
        className="relative w-full max-w-md border border-brand-border rounded-t-3xl sm:rounded-[26px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-mac-modal"
        style={{ background: 'var(--cb-float)', color: 'var(--cb-text)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-orange/15 text-brand-orange flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold font-display">Edit Profile</h3>
              <p className="text-[11px] text-[var(--cb-faint)]">Update photo, details & password</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[var(--cb-muted)] hover:bg-[var(--cb-well)] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5">
          {/* Profile Photo Picker */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative group">
              <img
                src={avatar || fallbackAvatar}
                alt={name || 'Profile'}
                className="w-24 h-24 rounded-full object-cover border-2 border-brand-orange/60 shadow-lg"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white flex items-center justify-center shadow-md border-2 border-[var(--cb-float)] transition-transform active:scale-90"
                title="Change profile photo"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-brand-border hover:bg-[var(--cb-well)] transition-colors flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5 text-brand-orange" />
                {avatar ? 'Change Photo' : 'Add Photo'}
              </button>
              {avatar && (
                <button
                  type="button"
                  onClick={() => setAvatar('')}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold text-rose-500 border border-rose-500/30 hover:bg-rose-500/10 transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
            </div>
          )}

          <div className="space-y-3.5 text-xs">
            {/* Name */}
            <div>
              <label className="font-semibold text-[var(--cb-muted)] block mb-1">Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Your full name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm focus:outline-none focus:border-brand-orange"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="font-semibold text-[var(--cb-muted)] block mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[var(--cb-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-brand-border text-sm focus:outline-none focus:border-brand-orange"
                />
              </div>
            </div>

            {/* Email (Read-only) */}
            <div className="p-3 rounded-xl border border-brand-border/60 flex items-center justify-between gap-2" style={{ background: 'var(--cb-well)' }}>
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-[var(--cb-faint)] shrink-0" />
                <span className="text-xs truncate text-[var(--cb-muted)]">{user?.email}</span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-brand-orange/15 text-brand-orange shrink-0">
                <Shield className="w-3 h-3" /> {user?.role || 'owner'}
              </span>
            </div>

            {/* Optional New Password */}
            <div>
              <label className="font-semibold text-[var(--cb-muted)] block mb-1">
                New Password <span className="font-normal text-[var(--cb-faint)]">(leave blank to keep current)</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 pr-10 py-2.5 rounded-xl border border-brand-border text-sm focus:outline-none focus:border-brand-orange"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--cb-faint)] hover:text-[var(--cb-text)]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-brand-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-xs font-semibold text-[var(--cb-muted)] hover:bg-[var(--cb-well)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-full text-xs font-bold bg-brand-orange hover:bg-brand-orange-hover text-white shadow-glow-sm flex items-center gap-1.5 transition-all disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
