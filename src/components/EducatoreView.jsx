import { useState, useMemo } from 'react';
import { Row, Col, Card, ProgressBar, Button } from 'react-bootstrap';
import { Target, Edit3, PlusCircle } from 'lucide-react';
import GoalModal from './GoalModal';

export default function EducatoreView({ gruppo, movimentiGruppo, setGruppi }) {
    const [showGoalModal, setShowGoalModal] = useState(false);

    const {
        saldoEffettivo,
        contantiInCassa,
        anticipiInSospeso,
        saldoPrevisto,
        numeroPreventivi,
        target,
        hasGoalAttivo,
        percentuale,
    } = useMemo(() => {
        if (!gruppo) {
            return {
                saldoEffettivo: 0,
                contantiInCassa: 0,
                anticipiInSospeso: 0,
                saldoPrevisto: 0,
                numeroPreventivi: 0,
                target: 0,
                hasGoalAttivo: false,
                percentuale: 0,
            };
        }

        const effettivi = movimentiGruppo.filter((m) => m.stato === 'effettivo');
        const preventivi = movimentiGruppo.filter((m) => m.stato === 'preventivo');

        // 1. Saldo contabile reale
        const saldo = effettivi.reduce(
            (acc, m) => (m.tipo === 'entrata' ? acc + m.importo : acc - m.importo),
            0
        );

        // 2. Spese anticipate da educatori non ancora rimborsate
        const anticipi = effettivi
            .filter((m) => m.tipo === 'uscita' && m.rimborsoA && !m.rimborsato)
            .reduce((acc, m) => acc + m.importo, 0);

        // 3. Soldi fisicamente ancora presenti nella busta del gruppo
        const contantiFisici = saldo + anticipi;

        // 4. Saldo previsto includendo i preventivi
        const deltaPreventivi = preventivi.reduce(
            (acc, m) => (m.tipo === 'entrata' ? acc + m.importo : acc - m.importo),
            0
        );
        const previsto = saldo + deltaPreventivi;

        // 5. Calcolo obiettivo raccolta fondi
        const goalTarget = Number(gruppo.goal_target || 0);
        const goalAttivo = goalTarget > 0;
        const perc = goalAttivo
            ? Math.min(100, Math.max(0, Math.round((saldo / goalTarget) * 100)))
            : 0;

        return {
            saldoEffettivo: saldo,
            contantiInCassa: contantiFisici,
            anticipiInSospeso: anticipi,
            saldoPrevisto: previsto,
            numeroPreventivi: preventivi.length,
            target: goalTarget,
            hasGoalAttivo: goalAttivo,
            percentuale: perc,
        };
    }, [gruppo, movimentiGruppo]);

    if (!gruppo) return null;

    const mostraRigaSecondaria = anticipiInSospeso > 0 || numeroPreventivi > 0;

    return (
        <>
            <Row className="g-3 mb-4">
                {/* Card Saldo Gruppo (a tutta larghezza se non c'è un goal attivo) */}
                <Col md={hasGoalAttivo ? 6 : 12}>
                    <Card className="border-0 shadow-sm h-100">
                        <Card.Body className="d-flex flex-column justify-content-between">
                            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                <div>
                                    <div className="text-muted small text-uppercase fw-semibold">
                                        Saldo Contabile — {gruppo.nome}
                                    </div>
                                    <h2
                                        className={`fw-bold my-1 ${saldoEffettivo >= 0 ? 'text-success' : 'text-danger'
                                            }`}
                                    >
                                        € {saldoEffettivo.toFixed(2)}
                                    </h2>
                                </div>

                                {!hasGoalAttivo && (
                                    <Button
                                        size="sm"
                                        variant="outline-primary"
                                        onClick={() => setShowGoalModal(true)}
                                        className="d-inline-flex align-items-center gap-1 text-nowrap"
                                    >
                                        <PlusCircle size={15} />
                                        <span>Avvia raccolta fondi</span>
                                    </Button>
                                )}
                            </div>

                            {mostraRigaSecondaria && (
                                <div className="d-flex flex-wrap gap-3 small text-muted pt-2 border-top">
                                    {anticipiInSospeso > 0 && (
                                        <span>
                                            Contanti fisici in busta:{' '}
                                            <strong className="text-primary">
                                                € {contantiInCassa.toFixed(2)}
                                            </strong>
                                        </span>
                                    )}

                                    {numeroPreventivi > 0 && (
                                        <span>
                                            Saldo previsto ({numeroPreventivi} prev.):{' '}
                                            <strong className={saldoPrevisto >= 0 ? 'text-dark' : 'text-danger'}>
                                                € {saldoPrevisto.toFixed(2)}
                                            </strong>
                                        </span>
                                    )}
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>

                {/* Card Obiettivo Raccolta Fondi (visibile solo se avviato) */}
                {hasGoalAttivo && (
                    <Col md={6}>
                        <Card className="border-0 shadow-sm h-100">
                            <Card.Body className="d-flex flex-column justify-content-between">
                                <div>
                                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                        <div className="d-flex align-items-center gap-2">
                                            <Target size={18} className="text-primary flex-shrink-0" />
                                            <span className="fw-bold">{gruppo.goal_title}</span>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="light"
                                            onClick={() => setShowGoalModal(true)}
                                            className="border d-inline-flex align-items-center gap-1 py-0 px-2"
                                            title="Modifica o chiudi obiettivo"
                                        >
                                            <Edit3 size={13} />
                                            <span className="small">Modifica</span>
                                        </Button>
                                    </div>

                                    <div className="d-flex justify-content-between small text-muted mb-1">
                                        <span>
                                            Raccolti: <strong>€ {Math.max(0, saldoEffettivo).toFixed(2)}</strong>
                                        </span>
                                        <span>
                                            Obiettivo: <strong>€ {target.toFixed(2)}</strong> ({percentuale}%)
                                        </span>
                                    </div>

                                    <ProgressBar
                                        now={percentuale}
                                        variant={percentuale >= 100 ? 'success' : 'primary'}
                                        style={{ height: '10px' }}
                                    />
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                )}
            </Row>

            <GoalModal
                show={showGoalModal}
                onHide={() => setShowGoalModal(false)}
                gruppo={gruppo}
                setGruppi={setGruppi}
            />
        </>
    );
}