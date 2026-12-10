import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

export default function ImpersonationBar() {
  const { impersonator, currentUser, stopImpersonating } = useStore();
  const nav = useNavigate();
  if (!impersonator) return null;
  return (
    <div className="sticky top-0 z-50 flex items-center justify-center gap-3 bg-violet-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white">
      <Eye size={16} />
      <span className="truncate">Admin view: you are seeing Repeato as <b>{currentUser?.name}</b> ({currentUser?.role})</span>
      <button className="rounded-lg bg-white/20 px-2.5 py-1 hover:bg-white/30" onClick={() => { stopImpersonating(); nav('/admin/pages'); }}>Exit</button>
    </div>
  );
}
