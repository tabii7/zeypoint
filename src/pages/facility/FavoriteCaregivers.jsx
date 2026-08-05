import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { Star, X, Send } from 'lucide-react';

export default function FavoriteCaregivers() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!facility) return;
    try {
      const fav = await api.entities.FavoriteCaregiver.filter({ organization_id: facility.id }, '-added_at').catch(() => []);
      setFavorites(fav || []);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [facility]);

  const remove = async (f) => {
    if (!confirm(`Remove ${f.caregiver_name} from favorites?`)) return;
    try {
      await api.entities.FavoriteCaregiver.delete(f.id);
      setFavorites((p) => p.filter((x) => x.id !== f.id));
      toast({ title: 'Removed from favorites' });
    } catch (e) {
      toast({ title: 'Could not remove', description: e.message, variant: 'destructive' });
    }
  };

  if (loading) return <Page><LoadingState label="Loading favorites…" /></Page>;

  return (
    <Page max="max-w-4xl">
      <PageHeader title="Favorite Caregivers" subtitle="Your preferred pool, offered first for replacements and new shifts." />
      {favorites.length === 0 ? (
        <EmptyState icon={Star} title="No favorite caregivers yet" message="Add caregivers from the directory or applicants page to build your preferred pool." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {favorites.map((f) => (
            <Card key={f.id}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#0288D1]/10 flex items-center justify-center text-[#0288D1]"><Star className="w-5 h-5" /></div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[#172033]">{f.caregiver_name}</p>
                  <p className="text-sm text-[#667085]">{f.caregiver_profession || '—'}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-3 pt-3 border-t border-[#E6E8EF]">
                <button className="px-3 py-1.5 rounded-lg bg-[#2E1A47]/10 text-[#2E1A47] text-xs font-semibold flex items-center gap-1"><Send className="w-3.5 h-3.5" /> Invite to shift</button>
                <button onClick={() => remove(f)} className="ml-auto px-3 py-1.5 rounded-lg bg-red-50 text-[#D93045] text-xs font-semibold flex items-center gap-1"><X className="w-3.5 h-3.5" /> Remove</button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}