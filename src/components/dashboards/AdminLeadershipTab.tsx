import React, { useState } from 'react';
import { Clock, Pencil, Plus, Send, Trash2, Upload, UserRound, X } from 'lucide-react';
import { apiRequest, fileToBase64 } from '../../services/api';
import type { LeadershipMember, MediaAsset } from '../../types/campus';
import { sanitizeUrl } from '../../utils/sanitize';

interface AdminLeadershipTabProps {
  members: LeadershipMember[];
  onChanged: () => Promise<void>;
  notify: (msg: string) => void;
  setError: (msg: string | null) => void;
}

export const AdminLeadershipTab: React.FC<AdminLeadershipTabProps> = ({
  members,
  onChanged,
  notify,
  setError,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('');
  const [description, setDescription] = useState('');
  const [focusAreasText, setFocusAreasText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [telegramHandle, setTelegramHandle] = useState('');
  const [telegramUrl, setTelegramUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [busy, setBusy] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setRole('');
    setDescription('');
    setFocusAreasText('');
    setPhotoUrl('');
    setWorkingHours('');
    setTelegramHandle('');
    setTelegramUrl('');
    setSortOrder(String(members.length + 1));
  };

  const startEdit = (member: LeadershipMember) => {
    setEditingId(member.id);
    setFullName(member.fullName);
    setRole(member.role || '');
    setDescription(member.description || '');
    setFocusAreasText((member.focusAreas || []).join('\n'));
    setPhotoUrl(member.photoUrl || '');
    setWorkingHours(member.workingHours || '');
    setTelegramHandle(member.telegramHandle || '');
    setTelegramUrl(member.telegramUrl || '');
    setSortOrder(String(member.sortOrder ?? 1));
    setError(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiRequest<{ asset: MediaAsset }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      setPhotoUrl(res.asset.url);
      notify(`Rasm yuklandi: ${res.asset.fileName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rasm yuklashda xatolik');
    } finally {
      e.target.value = '';
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (fullName.trim().length < 2) {
      setError('Ism kamida 2 ta belgidan iborat bo‘lishi kerak.');
      return;
    }

    const focusAreas = focusAreasText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      fullName: fullName.trim(),
      role: role.trim(),
      description: description.trim(),
      focusAreas,
      photoUrl: photoUrl.trim(),
      workingHours: workingHours.trim(),
      telegramHandle: telegramHandle.trim(),
      telegramUrl: telegramUrl.trim(),
      sortOrder: Number(sortOrder) || 1,
    };

    setBusy(true);
    setError(null);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/leadership/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Rahbariyat profili yangilandi.');
      } else {
        await apiRequest('/api/admin/leadership', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Yangi rahbariyat profili qo‘shildi.');
      }
      resetForm();
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik yuz berdi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (member: LeadershipMember) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/admin/leadership/${member.id}`, { method: 'DELETE' });
      if (editingId === member.id) resetForm();
      notify(`${member.fullName} ro‘yxatdan o‘chirildi.`);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘chirishda xatolik yuz berdi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 space-y-4 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {editingId ? 'Rahbariyat profilini tahrirlash' : 'Yangi rahbariyat a’zosi'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              Bekor qilish
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              To‘liq ism *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Javlonbek"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Tartib raqami
            </label>
            <input
              type="number"
              min={1}
              max={999}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Lavozimi (ixtiyoriy)
          </label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Masalan: CAMPUS AYTI ACADEMY asoschisi"
            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Tavsifi (ixtiyoriy)
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Qisqa ma’lumot..."
            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Asosiy yo‘nalishlar (har qatorda bittadan)
          </label>
          <textarea
            rows={3}
            value={focusAreasText}
            onChange={(e) => setFocusAreasText(e.target.value)}
            placeholder={"Innovatsion ta’limga e’tibor\nAI vositalari bilan ishlash"}
            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Portret rasmi URL yoki yuklash
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="/assets/..."
              className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]">
              <Upload className="h-3.5 w-3.5" />
              Yuklash
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Ish vaqti
            </label>
            <input
              type="text"
              value={workingHours}
              onChange={(e) => setWorkingHours(e.target.value)}
              placeholder="08:00 – 19:00"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Telegram username
            </label>
            <input
              type="text"
              value={telegramHandle}
              onChange={(e) => setTelegramHandle(e.target.value)}
              placeholder="@Nursaid_inno"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Telegram havolasi
          </label>
          <input
            type="url"
            value={telegramUrl}
            onChange={(e) => setTelegramUrl(e.target.value)}
            placeholder="https://t.me/Nursaid_inno"
            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-60 transition-colors"
        >
          {editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {editingId ? 'O‘zgarishlarni saqlash' : 'Qo‘shish'}
        </button>
      </form>

      {/* Cards List */}
      <div className="lg:col-span-7 space-y-4">
        {members.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-8 text-center text-sm text-slate-500">
            Hozircha rahbariyat a’zolari qo‘shilmagan.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {members.map((member) => {
              const safePhoto = sanitizeUrl(member.photoUrl, '');
              const safeTg = sanitizeUrl(member.telegramUrl, '');
              return (
                <div
                  key={member.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#050B18]">
                    {safePhoto ? (
                      <img
                        src={safePhoto}
                        alt={member.fullName}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#00E5FF]/50">
                        <UserRound className="h-12 w-12" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-slate-900 dark:text-white">
                          {member.fullName}
                        </h3>
                        <span className="font-mono text-[10px] rounded border border-[#1677FF]/30 px-1.5 py-0.5 text-[#1677FF] dark:text-[#00E5FF]">
                          #{member.sortOrder ?? 1}
                        </span>
                      </div>
                      {member.role ? (
                        <p className="mt-1 text-xs font-medium text-[#1677FF] dark:text-[#00E5FF]">
                          {member.role}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs italic text-slate-400">
                          Lavozim kiritilmagan — tahrirlash orqali qo‘shish mumkin
                        </p>
                      )}
                      {member.description && (
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                          {member.description}
                        </p>
                      )}
                      {(member.workingHours || safeTg) && (
                        <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-300">
                          {member.workingHours && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-[#A78BFA]" />
                              {member.workingHours}
                            </span>
                          )}
                          {safeTg && (
                            <a
                              href={safeTg}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                            >
                              <Send className="h-3 w-3" />
                              {member.telegramHandle || 'Telegram'}
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 border-t border-slate-200 dark:border-[#1677FF]/20 pt-3">
                      <button
                        type="button"
                        onClick={() => startEdit(member)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#1677FF]/40 px-3 py-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/10"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Tahrirlash
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(member)}
                        disabled={busy}
                        aria-label="O'chirish"
                        className="inline-flex items-center justify-center rounded-lg border border-red-400/35 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
