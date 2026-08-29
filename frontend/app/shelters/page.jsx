'use client';
import AppLayout from '../../components/layout/AppLayout';
import { useDisaster } from '../../context/DisasterContext';
import { Home, MapPin, Phone, Droplets, Utensils, Heart, BedDouble } from 'lucide-react';

const TYPE_ICONS = {
  relief_camp: '🏕️', hospital: '🏥', police_station: '👮', fire_station: '🚒',
  high_ground: '⛰️', open_ground: '🏞️',
};

export default function SheltersPage() {
  const { shelters } = useDisaster();

  return (
    <AppLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-display text-white flex items-center gap-2">
          <Home size={22} className="text-cyan-400" /> Shelters & Evacuation Centers
          <span className="text-sm font-mono text-slate-500 ml-2">{shelters.length} active</span>
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shelters.map(shelter => {
            const pct = shelter.capacity ? Math.round((shelter.current_occupancy / shelter.capacity) * 100) : 0;
            const isOvercrowded = pct > 85;
            return (
              <div key={shelter.id} className={`bg-[#111d33]/80 border rounded-xl p-4 backdrop-blur transition-colors ${
                isOvercrowded ? 'border-orange-500/30' : 'border-[#1a2d45] hover:border-[#2a4060]'
              }`}>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{TYPE_ICONS[shelter.type] || '🏠'}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-white truncate">{shelter.name}</h3>
                    <p className="text-[10px] text-slate-500">{shelter.type?.replace('_', ' ')} • {shelter.district}</p>
                  </div>
                </div>

                {/* Capacity bar */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">Occupancy</span>
                    <span className={isOvercrowded ? 'text-orange-400' : 'text-slate-400'}>
                      {shelter.current_occupancy}/{shelter.capacity || '?'} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#0a1628] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(pct, 100)}%`,
                        background: pct > 90 ? '#ef4444' : pct > 70 ? '#f59e0b' : '#06b6d4',
                      }} />
                  </div>
                </div>

                {/* Amenities */}
                <div className="flex items-center gap-3 mt-3">
                  {shelter.food_available && (
                    <span className="text-[10px] text-slate-400 flex items-center gap-1" title="Food available">
                      <Utensils size={10} className="text-emerald-400" /> Food
                    </span>
                  )}
                  {shelter.water_available && (
                    <span className="text-[10px] text-slate-400 flex items-center gap-1" title="Water available">
                      <Droplets size={10} className="text-blue-400" /> Water
                    </span>
                  )}
                  {shelter.medical_available && (
                    <span className="text-[10px] text-slate-400 flex items-center gap-1" title="Medical facilities">
                      <Heart size={10} className="text-red-400" /> Medical
                    </span>
                  )}
                  {shelter.beds_available > 0 && (
                    <span className="text-[10px] text-slate-400 flex items-center gap-1" title="Beds available">
                      <BedDouble size={10} className="text-purple-400" /> {shelter.beds_available} beds
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-500">
                  {shelter.contact_number && (
                    <span className="flex items-center gap-1">
                      <Phone size={9} /> {shelter.contact_number}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <MapPin size={9} /> {shelter.latitude?.toFixed(3)}, {shelter.longitude?.toFixed(3)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
