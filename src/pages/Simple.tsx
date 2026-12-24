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

export const Missing = () => (
  <div className="p-8 text-center">
    <p className="mb-3">Page introuvable.</p>
    <Link className="text-secondary underline" to="/app">Retour</Link>
  </div>
);
