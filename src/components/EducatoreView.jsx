import { Row, Col, Card, Badge, Button, ProgressBar } from 'react-bootstrap';
import { TrendingUp, TrendingDown, Target } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function EducatoreView({ gruppo, setGruppi }) {
    if (!gruppo) return null;

    const handleAggiornaGoal = async () => {
        const nuovoTitolo = window.prompt(
            'Titolo obiettivo raccolta fondi:',
            gruppo.goalTitolo || 'Autofinanziamento Attività'
        );
        if (nuovoTitolo === null) return;

        const nuovoTarget = window.prompt(
            'Importo obiettivo da raggiungere (€):',
            gruppo.goalTarget || '500'
        );
        if (nuovoTarget === null || isNaN(Number(nuovoTarget))) return;

        const targetNumerico = Number(nuovoTarget);

        const { error } = await supabase
            .from('gruppi')
            .update({ goal_titolo: nuovoTitolo, goal_target: targetNumerico })
            .eq('id', gruppo.id);

        if (error) {
            alert('Errore aggiornamento goal: ' + error.message);
            return;
        }

        setGruppi((prev) =>
            prev.map((g) =>
                g.id === gruppo.id
                    ? { ...g, goalTitolo: nuovoTitolo, goalTarget: targetNumerico }
                    : g
            )
        );
    };

    const percentualeGoal =
        gruppo.goalTarget > 0
            ? Math.min(100, (gruppo.raccoltoGoal / gruppo.goalTarget) * 100)
            : 0;

    return (
        <Row className="g-3 mb-4">
            <Col md={6}>
                <Card className="border-0 shadow-sm h-100">
                    <Card.Body>
                        <div className="d-flex justify-content-between">
                            <span className="text-muted small fw-semibold text-uppercase">
                                Saldo Disponibile Gruppo
                            </span>
                            <Badge bg="secondary">
                                Budget iniziale: € {gruppo.budgetIniziale}
                            </Badge>
                        </div>

                        <div className="display-5 fw-bold text-primary my-2">
                            € {gruppo.saldoAttuale.toFixed(2)}
                        </div>

                        <div className="d-flex gap-3 small">
                            <span className="text-success d-flex align-items-center gap-1">
                                <TrendingUp size={16} /> Entrate: € {gruppo.entrateEffettive.toFixed(2)}
                            </span>
                            <span className="text-danger d-flex align-items-center gap-1">
                                <TrendingDown size={16} /> Uscite: € {gruppo.usciteEffettive.toFixed(2)}
                            </span>
                        </div>

                        {gruppo.preventiviUscita > 0 && (
                            <div className="mt-2 pt-2 border-top small text-warning fw-semibold">
                                Hai € {gruppo.preventiviUscita.toFixed(2)} di preventivi in attesa
                                (Saldo stimato: € {gruppo.saldoPrevisionale.toFixed(2)})
                            </div>
                        )}
                    </Card.Body>
                </Card>
            </Col>

            <Col md={6}>
                <Card className="border-0 shadow-sm h-100">
                    <Card.Body className="d-flex flex-column justify-content-between">
                        <div>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted small fw-semibold text-uppercase d-flex align-items-center gap-1">
                                    <Target size={16} className="text-success" /> Obiettivo Raccolta Fondi
                                </span>
                                <Button
                                    variant="outline-secondary"
                                    size="sm"
                                    onClick={handleAggiornaGoal}
                                >
                                    Modifica Goal
                                </Button>
                            </div>

                            {gruppo.goalTarget > 0 ? (
                                <>
                                    <h5 className="fw-bold mb-1">{gruppo.goalTitolo}</h5>
                                    <div className="d-flex justify-content-between small mb-1">
                                        <span>
                                            Raccolti: <strong>€ {gruppo.raccoltoGoal.toFixed(2)}</strong>
                                        </span>
                                        <span>
                                            Target: <strong>€ {gruppo.goalTarget.toFixed(2)}</strong>
                                        </span>
                                    </div>
                                    <ProgressBar
                                        now={percentualeGoal}
                                        variant="success"
                                        animated
                                        style={{ height: '14px' }}
                                    />
                                </>
                            ) : (
                                <p className="text-muted small my-3">
                                    Nessun obiettivo di raccolta fondi attivo. Clicca su "Modifica Goal" per
                                    impostarne uno (es. vendita torte per il campo estivo).
                                </p>
                            )}
                        </div>

                        <div className="small text-muted mt-2">
                            * I movimenti registrati con categoria "Autofinanziamento" alimentano
                            automaticamente questa barra.
                        </div>
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );
}