import { Link } from 'react-router-dom';
import { Brand } from '../ui/Logo';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Brand />
            <p className="footer-about">
              Observação Agroambiental Sensorizada, Inteligente e Sustentável. Medições do campo e análise de fotos para acompanhar a qualidade das uvas.
            </p>
          </div>
          <div>
            <h4>Plataforma</h4>
            <ul>
              <li><Link to="/dashboard">Visão geral</Link></li>
              <li><Link to="/monitoramento">Monitoramento</Link></li>
              <li><Link to="/analises">Análise de fotos</Link></li>
              <li><Link to="/historico">Histórico</Link></li>
            </ul>
          </div>
          <div>
            <h4>Conhecimento</h4>
            <ul>
              <li><Link to="/uvas">Uvas e viticultura</Link></li>
              <li><Link to="/#vale">Vale do São Francisco</Link></li>
              <li><Link to="/sobre">Sobre a OASIS</Link></li>
            </ul>
          </div>
          <div>
            <h4>Projeto</h4>
            <ul>
              <li>Projeto Integrador</li>
              <li>Inteligência de Dados no Vale do São Francisco</li>
              <li><Link to="/login">Entrar na plataforma</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} OASIS · Projeto Integrador: Inteligência de Dados no Vale do São Francisco</span>
          <span>Observar, medir, analisar e cuidar do vinhedo</span>
        </div>
      </div>
    </footer>
  );
}
