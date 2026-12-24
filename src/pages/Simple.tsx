import { Link } from 'react-router-dom';
import { Badge, Button, Card } from '../components/ui';

export const Dashboard = () => (
  <div className="space-y-3">
    <h1 className="text-3xl font-bold">Tableau de bord</h1>
    <Card>L’écran P07 sera réalisé au lot 7.</Card>
  </div>
);

export const Design = () => (
  <div className="space-y-4">
    <h1 className="text-3xl font-bold">Design system</h1>
    <div className="flex flex-wrap gap-2"><Button>Principal</Button><Button variant="outline">Secondaire</Button></div>
    <div className="flex flex-wrap gap-2">
      <Badge tone="success">Validé</Badge><Badge tone="pending">En attente</Badge>
      <Badge tone="danger">Rejeté</Badge><Badge tone="info">Information</Badge>
    </div>
    <p className="font-display text-4xl">Vovinam Việt Võ Đạo</p>
    <p className="font-vitrine">Texte de la vitrine</p>
  </div>
);

export const Home = () => (
  <div className="p-8 text-center font-vitrine">
    <p className="mb-3">La vitrine du club arrive au lot 3.</p>
    <Link className="text-secondary underline" to="/connexion">Espace Membre</Link>
  </div>
);

export const Missing = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-vitrine-page p-8 text-center font-vitrine">
    <img src="/logo.png" alt="Vovinam UGB" width={96} height={96} />
    <p className="font-display text-7xl text-secondary">404</p>
    <h1 className="font-display text-3xl">Page introuvable</h1>
    <p className="text-ink-soft">L’adresse demandée n’existe pas ou a été déplacée.</p>
    <Link className="rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white" to="/">Retour à l’accueil</Link>
  </div>
);
