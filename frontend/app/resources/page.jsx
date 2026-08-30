'use client';
import { useState } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { useDisaster } from '../../context/DisasterContext';
import { CardGridSkeleton } from '../../components/LoadingSkeletons';
import { Package, AlertCircle } from 'lucide-react';

const CATEGORY_ICONS = {
  food: '🍚', water: '💧', medicine: '💊', rescue_equipment: '🔧', vehicles: '🚑',
  shelter_supplies: '🏠', clothing: '👕', communication: '📡', fuel: '⛽',
  generators: '🔌', blankets: '🛏️', tents: '⛺', first_aid: '🩹', other: '📦',
};

export default function ResourcesPage() {
  const { resources, loading } = useDisaster();
  const [categoryFilter, setCategoryFilter] = useState('');

  if (loading) {
    return <AppLayout><div className="space-y-4"><CardGridSkeleton cards={9} /></div></AppLayout>;
  }

  const filtered = categoryFilter ? resources.filter(r => r.category === categoryFilter) : resources;
  const categories = [...new Set(resources.map(r => r.category))].sort();

  return (
    <AppLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-display text-white flex items-center gap-2">
          <Package size={22} className="text-purple-400" /> Resource Inventory
          <span className="text-sm font-mono text-slate-500 ml-2">{filtered.length} items</span>
        </h1>

        {/* Category filter */}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setCategoryFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${!categoryFilter ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-[#111d33] text-slate-400 border border-[#1a2d45] hover:text-white'}`}>
            All
          </button>
          {categories.map(cat => (
            <button key={cat} onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${categoryFilter === cat ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-[#111d33] text-slate-400 border border-[#1a2d45] hover:text-white'}`}>
              {CATEGORY_ICONS[cat] || '📦'} {cat.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Resource grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(resource => {
            const pct = resource.quantity ? Math.round((resource.available / resource.quantity) * 100) : 0;
            const isLow = ['critical', 'depleted', 'low_stock'].includes(resource.status);
            return (
              <div key={resource.id} className={`bg-[#111d33]/80 border rounded-xl p-4 backdrop-blur transition-colors ${
                isLow ? 'border-red-500/30 hover:border-red-500/50' : 'border-[#1a2d45] hover:border-[#2a4060]'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{CATEGORY_ICONS[resource.category] || '📦'}</span>
                    <div>
                      <h3 className="text-sm font-medium text-white">{resource.name}</h3>
                      <p className="text-[10px] text-slate-500">{resource.warehouse_name || resource.address || '—'}</p>
                    </div>
                  </div>
                  {isLow && <AlertCircle size={16} className="text-red-400 animate-pulse" />}
                </div>

                <div className="mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">Available: {resource.available}/{resource.quantity} {resource.unit}</span>
                    <span className={isLow ? 'text-red-400' : 'text-emerald-400'}>{pct}%</span>
                  </div>
                  <div className="h-2 bg-[#0a1628] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        background: pct <= 20 ? '#ef4444' : pct <= 50 ? '#f59e0b' : '#10b981',
                      }} />
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3">
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    resource.status === 'depleted' ? 'bg-red-500/20 text-red-400' :
                    resource.status === 'critical' ? 'bg-orange-500/20 text-orange-400' :
                    resource.status === 'low_stock' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {resource.status?.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] text-slate-600">Allocated: {resource.allocated}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
