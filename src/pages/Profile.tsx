import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { User as UserIcon, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

const Profile: React.FC = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <div className="min-h-screen bg-bg-dark pt-24 pb-20 px-4 md:px-8">
      <div className="max-w-4xl mx-auto space-y-12">
        <header className="flex flex-col md:flex-row items-center gap-6 bg-bg-card p-8 rounded-2xl border border-white/5">
          <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center text-4xl font-black">
            {user.name.charAt(0)}
          </div>
          <div className="text-center md:text-left space-y-1">
            <h1 className="text-3xl font-bold">{user.name}</h1>
            <p className="text-gray-400">{user.email}</p>
          </div>
          <button 
            onClick={logout}
            className="md:ml-auto px-6 py-2 border border-white/10 rounded-lg hover:bg-white/5 transition-colors text-sm font-bold"
          >
            Sair da Conta
          </button>
        </header>

        <section className="bg-bg-card p-8 rounded-2xl border border-white/5 space-y-6">
          <div className="flex items-center gap-2">
            <UserIcon className="text-primary" />
            <h2 className="text-2xl font-bold">Informações da Conta</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-1">
              <p className="text-sm text-gray-500 uppercase font-bold tracking-wider">Nome Completo</p>
              <p className="text-lg font-medium">{user.name}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-gray-500 uppercase font-bold tracking-wider">E-mail</p>
              <p className="text-lg font-medium">{user.email}</p>
            </div>
            {user.whatsapp && (
              <div className="space-y-1">
                <p className="text-sm text-gray-500 uppercase font-bold tracking-wider">WhatsApp</p>
                <p className="text-lg font-medium">{user.whatsapp}</p>
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm text-gray-500 uppercase font-bold tracking-wider">Status da Conta</p>
              <div className="flex items-center gap-2 text-green-500">
                <CheckCircle size={18} />
                <span className="font-bold">Verificada</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Profile;
