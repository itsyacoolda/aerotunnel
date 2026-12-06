/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FileText, Wind } from 'lucide-react';

interface NavbarProps {
  onOpenReport: () => void;
  onSelectPreset: (preset: 'jet' | 'car' | 'drone' | 'airfoil') => void;
  onOpenDoc: (section: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenReport,
  onSelectPreset,
  onOpenDoc,
}) => {
  return (
    <header className="relative z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-[#090d16]/90 backdrop-blur-md border-b border-slate-800">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
        <Wind className="w-5 h-5 text-sky-400" />
        <span className="text-lg font-bold tracking-tight text-white font-['Plus_Jakarta_Sans']">
          AeroTunnel 3D
        </span>
      </div>

      {/* Zone 2: 4-5 concise single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300">
        <button
          onClick={() => onSelectPreset('jet')}
          className="hover:text-white transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
        >
          Fighter Jet
        </button>
        <button
          onClick={() => onSelectPreset('car')}
          className="hover:text-white transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
        >
          GT Race Car
        </button>
        <button
          onClick={() => onSelectPreset('drone')}
          className="hover:text-white transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
        >
          Quadcopter
        </button>
        <button
          onClick={() => onSelectPreset('airfoil')}
          className="hover:text-white transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
        >
          NACA 0012
        </button>
        <button
          onClick={() => onOpenDoc('theory')}
          className="hover:text-white transition-colors whitespace-nowrap shrink-0 hover:underline underline-offset-4"
        >
          Aero Principles
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onOpenReport}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors shadow-md whitespace-nowrap shrink-0"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Generate Report</span>
        </button>
      </div>
    </header>
  );
};
