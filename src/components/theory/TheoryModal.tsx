/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, X, ChevronRight, Activity, Compass } from 'lucide-react';

interface TheoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TheoryModal: React.FC<TheoryModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-[#0c1222] border border-slate-700 rounded-xl shadow-2xl p-6 md:p-8 text-slate-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">Aerodynamic Principles & Mathematical Formulations</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 text-xs text-slate-300 max-h-[65vh] overflow-y-auto pr-2 leading-relaxed">
          {/* Section 1 */}
          <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-lg">
            <h3 className="text-sm font-semibold text-sky-400 mb-1.5">
              1. Dynamic Pressure & Aerodynamic Forces
            </h3>
            <p className="mb-2">
              The fundamental driving parameter in fluid dynamics is dynamic pressure $q$, representing the kinetic energy per unit volume of fluid in motion:
            </p>
            <div className="p-2 bg-slate-950 rounded font-mono text-[11px] text-sky-300 mb-2">
              q = ½ · ρ · v²
            </div>
            <p>
              Aerodynamic drag force ($F_d$) and lift force ($F_l$) are dimensionless force coefficients scaled by dynamic pressure and reference area:
            </p>
            <div className="p-2 bg-slate-950 rounded font-mono text-[11px] text-sky-300 mt-2">
              F_drag = Cd · q · A_frontal &emsp;|&emsp; F_lift = Cl · q · A_planform
            </div>
          </div>

          {/* Section 2 */}
          <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-lg">
            <h3 className="text-sm font-semibold text-sky-400 mb-1.5">
              2. Reynolds Number (Re) & Dynamic Similarity
            </h3>
            <p className="mb-2">
              To match wind tunnel test conditions with real-world flight, the ratio of inertial forces to viscous forces must remain equivalent:
            </p>
            <div className="p-2 bg-slate-950 rounded font-mono text-[11px] text-sky-300 mb-2">
              Re = (ρ · v · L) / μ
            </div>
            <p>
              Where L is the characteristic chord or vehicle length, and μ is dynamic viscosity calculated via Sutherland's temperature law (1.81 × 10⁻⁵ Pa·s at standard sea level).
            </p>
          </div>

          {/* Section 3 */}
          <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-lg">
            <h3 className="text-sm font-semibold text-sky-400 mb-1.5">
              3. Drag Breakdown & Induced Vortex Drag
            </h3>
            <p className="mb-2">
              Total drag on an aerospace vehicle comprises zero-lift parasite drag (Cd0), form/pressure drag, skin friction drag, and lift-induced vortex drag (Cdi):
            </p>
            <div className="p-2 bg-slate-950 rounded font-mono text-[11px] text-sky-300 mb-2">
              Cd = Cd0 + Cdi = Cd0 + [ Cl² / (π · e · AR) ]
            </div>
            <p>
              Where AR is the wing aspect ratio (b² / S) and e is Oswald's span efficiency factor (typically 0.75 to 0.95). High aspect ratio wings minimize induced tip vortices.
            </p>
          </div>

          {/* Section 4 */}
          <div className="p-4 bg-slate-900/70 border border-slate-800 rounded-lg">
            <h3 className="text-sm font-semibold text-sky-400 mb-1.5">
              4. Boundary Layer Separation & Stall Dynamics
            </h3>
            <p>
              As angle of attack $\alpha$ increases beyond the critical threshold (typically $14^\circ - 18^\circ$ for subcritical foils), adverse pressure gradients ($\partial p / \partial x &gt; 0$) force the boundary layer to detach from the suction surface. This triggers a sudden collapse in lift ($C_l$) and a massive surge in separation drag, visually observable in the wind tunnel as turbulent recirculating smoke eddies.
            </p>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-md transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
