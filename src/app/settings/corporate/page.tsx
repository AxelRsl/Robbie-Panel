"use client";

import { useState } from "react";
import { Pencil, Trash2, Plus, MapPin } from "lucide-react";

type Robot = {
  id: number;
  type: string;
  name: string;
  serialNumber: string;
  version: string;
  activatedOn: string;
  mockLocation: string;
};

const initialRobots: Robot[] = [
  {
    id: 4,
    type: "CS-R-DR02",
    name: "Lucki bot",
    serialNumber: "K20SHW1B160240459A4D",
    version: "V10.1.2024062303 1163UO",
    activatedOn: "2026-01-08 06:10:41",
    mockLocation: "Álvaro Obregón 140, Cuernavaca",
  },
  {
    id: 3,
    type: "CS-R-SU03",
    name: "Lidd_Greeting Mini",
    serialNumber: "MC18HW2K100250321C4I9",
    version: "V11.1.20250515115 MINBUO",
    activatedOn: "2026-01-08 00:22:46",
    mockLocation: "Álvaro Obregón 140, Cuernavaca",
  },
  {
    id: 2,
    type: "CS-R-DR02C",
    name: "Lidd_Carry",
    serialNumber: "K22SHWTD180250342556",
    version: "V11.2.20250417116 CRBBUO",
    activatedOn: "2026-01-07 23:01:57",
    mockLocation: "Álvaro Obregón 140, Cuernavaca",
  },
  {
    id: 1,
    type: "CS-R-SG04",
    name: "Lidd_Greeting Nova",
    serialNumber: "MC0SIHW2A300250221DF0",
    version: "V11.9.20260113016 NVAUUO",
    activatedOn: "2026-01-06 22:40:26",
    mockLocation: "Álvaro Obregón 140, Cuernavaca",
  },
];

export default function CorporateInfoPage() {
  const [robots] = useState<Robot[]>(initialRobots);

  return (
    <div className="max-w-6xl mx-auto">
      {/* Company Info */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6">
        <div className="grid grid-cols-1 gap-3 text-sm">
          <InfoRow label="Company Name" value="LiddAI" />
          <InfoRow label="Address" value="Álvaro Obregón 140, Cuernavaca, Morelos" />
          <InfoRow label="Industry" value="Conversión de servicios en software" />
          <InfoRow label="Super Admin" value="Hector Martinez" />
          <InfoRow label="Phone Number" value="None" />
        </div>
      </div>

      {/* Robots Section */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              Robots
            </h2>
            <span className="text-sm text-pink-600 dark:text-pink-400 font-medium">
              {robots.length}
            </span>
          </div>
          <button className="flex items-center gap-1.5 px-4 py-2 border border-pink-500 text-pink-600 rounded-md text-sm hover:bg-pink-50 transition-colors">
            <Plus size={16} />
            Activate Robot Manually
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-slate-500 font-medium">
                <th className="py-3 px-3 w-12">No</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3">Serial Number</th>
                <th className="py-3 px-3">Version</th>
                <th className="py-3 px-3">Activated on</th>
                <th className="py-3 px-3 w-16">Rename</th>
                <th className="py-3 px-3">Mock Location</th>
                <th className="py-3 px-3 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {robots.map((robot) => (
                <tr
                  key={robot.id}
                  className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                >
                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">{robot.id}</td>
                  <td className="py-3 px-3 text-slate-700 dark:text-slate-300">{robot.type}</td>
                  <td className="py-3 px-3 text-pink-600 dark:text-pink-400 font-medium">
                    {robot.name}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-400 font-mono text-xs">
                    {robot.serialNumber}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-400 text-xs">
                    {robot.version}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{robot.activatedOn}</td>
                  <td className="py-3 px-3">
                    <button className="text-slate-400 hover:text-pink-600 transition-colors">
                      <Pencil size={15} />
                    </button>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1 text-slate-600 text-xs">
                      <MapPin size={13} className="text-slate-400" />
                      {robot.mockLocation}
                    </div>
                  </td>
                  <td className="py-3 px-3 flex items-center gap-2">
                    <button className="text-slate-400 hover:text-pink-600 transition-colors">
                      <Pencil size={15} />
                    </button>
                    <button className="text-slate-400 hover:text-red-600 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-500 dark:text-slate-400 w-36">{label}:</span>
      <span className="text-slate-800 dark:text-slate-100 font-medium">{value}</span>
    </div>
  );
}
