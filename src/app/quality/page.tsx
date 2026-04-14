"use client";

import Link from "next/link";
import { BarChart3, Settings, Bot, ArrowRight } from "lucide-react";

export default function QualityPage() {
  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="text-blue-600" size={24} />
          <h1 className="text-xl font-semibold text-gray-800">Robot Quality Assurance</h1>
        </div>
      </div>

      {/* Grafana Coming Soon */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center mb-6">
        <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <BarChart3 size={40} className="text-orange-500" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">Implementación de Grafana en proceso...</h2>
        <p className="text-gray-500 text-sm max-w-md mx-auto mb-6">
          Estamos trabajando en integrar dashboards de Grafana para monitorear métricas del robot en tiempo real: 
          batería, CPU, memoria, temperatura, y más.
        </p>
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
          <span className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
          En desarrollo
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-sm font-medium text-gray-700 mb-4">Acciones rápidas</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link 
            href="/settings/robot"
            className="flex items-center gap-4 p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors group"
          >
            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
              <Bot size={24} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-800">Configurar Robot</p>
              <p className="text-xs text-gray-500">Conectar al robot por IP local</p>
            </div>
            <ArrowRight size={20} className="text-blue-600 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link 
            href="/retail"
            className="flex items-center gap-4 p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors group"
          >
            <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
              <Settings size={24} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-800">Gestionar Productos</p>
              <p className="text-xs text-gray-500">Editar catálogo del robot</p>
            </div>
            <ArrowRight size={20} className="text-green-600 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
