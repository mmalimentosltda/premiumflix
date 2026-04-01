import React from 'react';
import { Play, Facebook, Instagram, Twitter, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer className="bg-bg-card border-t border-white/5 pt-16 pb-8 px-4 md:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
        <div className="space-y-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-primary p-1 rounded">
              <Play fill="white" size={20} />
            </div>
            <span className="text-2xl font-black tracking-tighter text-white uppercase italic">
              Premium<span className="text-primary">Flix</span>
            </span>
          </Link>
          <p className="text-gray-400 text-sm leading-relaxed">
            A melhor experiência de streaming premium do Brasil. Filmes e séries em alta definição, onde e quando você quiser.
          </p>
          <div className="flex items-center gap-4">
            <a href="#" className="text-gray-400 hover:text-primary transition-colors"><Facebook size={20} /></a>
            <a href="#" className="text-gray-400 hover:text-primary transition-colors"><Instagram size={20} /></a>
            <a href="#" className="text-gray-400 hover:text-primary transition-colors"><Twitter size={20} /></a>
            <a href="#" className="text-gray-400 hover:text-primary transition-colors"><Youtube size={20} /></a>
          </div>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6">Navegação</h4>
          <ul className="space-y-4 text-sm text-gray-400">
            <li><Link to="/" className="hover:text-primary transition-colors">Início</Link></li>
            <li><Link to="/movies" className="hover:text-primary transition-colors">Filmes</Link></li>
            <li><Link to="/series" className="hover:text-primary transition-colors">Séries</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6">Suporte</h4>
          <ul className="space-y-4 text-sm text-gray-400">
            <li><a href="#" className="hover:text-primary transition-colors">Central de Ajuda</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Termos de Uso</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Privacidade</a></li>
            <li><a href="https://wa.me/5584994273270" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">Contato</a></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500">
        <p>© 2026 Premium Flix. Todos os direitos reservados.</p>
        <div className="flex items-center gap-6">
          <span>Desenvolvido com ❤️ para amantes de cinema.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
