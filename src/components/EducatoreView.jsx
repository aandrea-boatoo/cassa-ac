import { useState, useMemo } from 'react';
import { Row, Col, Card, ProgressBar, Button, Badge } from 'react-bootstrap';
import { Target, Edit3, PlusCircle, ListChecks, Trophy, X } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import GoalModal from './GoalModal';
import GoalMovimentiModal from './GoalMovimentiModal';

export default function EducatoreView({
    gruppo,
    movimentiGruppo,
    setGruppi,
    setMovimenti,
}) {
    const [showGoalModal, setShowGoalModal] = useState(false);
    const [showGoalMovimentiModal, setShowGoalMovimentiModal] = useState(false);

    const {
        saldoEffettivo,
        contantiInCassa,
        anticipiInSospeso,
        saldoPrevisto,
        numeroPreventivi,
        titoloGoal,
        target,
        hasGoalAttivo,
        raccoltiGoal,
        numeroMovimentiGoal,
        percentuale,
        goalRaggiunti,
    } = useMemo(() => {
        if (!gruppo) {
            return {
                saldoEffettivo: 0,
                contantiInCassa: 0,
                anticipiInSospeso: 0,
                saldoPrevisto: 0,
                numeroPreventivi: 0,
                titoloGoal: '',
                target: 0,
                hasGoalAttivo: false,
                raccoltiGoal: 0,
                numeroMovimentiGoal: 0,
                percentuale: 0,
                goalRaggiunti: [],
            };
        }

        const effettivi = movimentiGruppo.filter((m) => m.stato === 'effettivo');
        const preventivi = movimentiGruppo.filter((m) => m.stato === 'preventivo');

        const budgetIniziale = Number(gruppo.budgetIniziale ?? gruppo.budget_iniziale ?? 0);

        const saldo = effettivi.reduce(
            (acc, m) => (m.tipo === 'entrata' ? acc + m.importo : acc - m.importo),
            budgetIniziale
        );

        const anticipi = effettivi
            .filter((m) => m.tipo === 'uscita' && m.rimborsoA && !m.rimborsato)
            .reduce((acc, m) => acc + m.importo, 0);

        const contantiFisici = saldo + anticipi;

        const deltaPreventivi = preventivi.reduce(
            (acc, m) => (m.tipo === 'entrata' ? acc + m.importo : acc - m.importo),
            0
        );
        const previsto = saldo + deltaPreventivi;

        const titolo = gruppo.goalTitolo ?? gruppo.goal_titolo ?? '';
        const goalTarget = Number(gruppo.goalTarget ?? gruppo.goal_target ?? 0);
        const goalAttivo = goalTarget > 0;

        const movimentiNelGoal = effettivi.filter((m) => m.inGoal);
        const nettoGoal = movimentiNelGoal.reduce(
            (acc, m) => (m.tipo === 'entrata' ? acc + m.importo : acc - m.importo),
            0
        );

        const perc = goalAttivo
            ? Math.min(100, Math.max(0, Math.round((nettoGoal / goalTarget) * 100)))
            : 0;

        const raggiunti = Array.isArray(gruppo.goalRaggiunti)
            ? gruppo.goalRaggiunti
            : Array.isArray(gruppo.goal_raggiunti)
                ? gruppo.goal_raggiunti
                : [];

        return {
            saldoEffettivo: saldo,
            contantiInCassa: contantiFisici,
            anticipiInSospeso: anticipi,
            saldoPrevisto: previsto,
            numeroPreventivi: preventivi.length,
            titoloGoal: titolo,
            target: goalTarget,
            hasGoalAttivo: goalAttivo,
            raccoltiGoal: nettoGoal,
            numeroMovimentiGoal: movimentiNelGoal.length,
            percentuale: perc,
            goalRaggiunti: raggiunti,
        };
    }, [gruppo, movimentiGruppo]);

    const handleRimuoviDaStorico = async (idStorico) => {
        if (!window.confirm('Rimuovere questo traguardo dallo storico?')) return;

        const aggiornati = goalRaggiunti.filter((item) => item.id !== idStorico);
        const { error } = await supabase
            .from('gruppi')
            .update({ goal_raggiunti: aggiornati })
            .eq('id', gruppo.id);

        if (!error) {
            setGruppi((prev) =>
                prev.map((g) =>
                    g.id === gruppo.id ? { ...g, goalRaggiunti: aggiornati } : g
                )
            );
        }
    };

    if (!gruppo) return null;

    const mostraRigaSecondaria = anticipiInSospeso > 0 || numeroPreventivi > 0;

    return (
        <>
            <Row className="g-3 mb-3">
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

                {hasGoalAttivo && (
                    <Col md={6}>
                        <Card className="border-0 shadow-sm h-100">
                            <Card.Body className="d-flex flex-column justify-content-between">
                                <div>
                                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                        <div className="d-flex align-items-center gap-2">
                                            <Target size={18} className="text-primary flex-shrink-0" />
                                            <span className="fw-bold">{titoloGoal}</span>
                                        </div>

                                        <div className="d-flex gap-1">
                                            <Button
                                                size="sm"
                                                variant="outline-primary"
                                                onClick={() => setShowGoalMovimentiModal(true)}
                                                className="d-inline-flex align-items-center gap-1 py-0 px-2"
                                                title="Scegli quali entrate e spese contare nell'obiettivo"
                                            >
                                                <ListChecks size={14} />
                                                <span className="small">Voci ({numeroMovimentiGoal})</span>
                                            </Button>

                                            <Button
                                                size="sm"
                                                variant="light"
                                                onClick={() => setShowGoalModal(true)}
                                                className="border d-inline-flex align-items-center gap-1 py-0 px-2"
                                                title="Modifica, archivia o elimina obiettivo"
                                            >
                                                <Edit3 size={13} />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="d-flex justify-content-between small text-muted mb-1">
                                        <span>
                                            Raccolti: <strong>€ {Math.max(0, raccoltiGoal).toFixed(2)}</strong>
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

            {/* Piccola striscia discreta con gli obiettivi già raggiunti */}
            {goalRaggiunti.length > 0 && (
                <div className="d-flex flex-wrap align-items-center gap-2 mb-4 px-1">
                    <span className="small text-muted d-inline-flex align-items-center gap-1 fw-medium">
                        <Trophy size={14} className="text-warning" />
                        <span>Traguardi raggiunti:</span>
                    </span>

                    {goalRaggiunti.map((item) => (
                        <Badge
                            key={item.id}
                            bg="success"
                            className="bg-opacity-10 text-success border border-success border-opacity-25 d-inline-flex align-items-center gap-1 py-1 px-2 fw-normal"
                        >
                            <span className="fw-semibold">{item.titolo}</span>
                            <span>
                                (€ {Number(item.raccolti ?? item.target).toFixed(0)} / €{' '}
                                {Number(item.target).toFixed(0)})
                            </span>
                            <button
                                type="button"
                                onClick={() => handleRimuoviDaStorico(item.id)}
                                className="btn btn-sm p-0 ms-1 text-success opacity-75"
                                title="Rimuovi dallo storico"
                                aria-label="Rimuovi traguardo"
                            >
                                <X size={12} />
                            </button>
                        </Badge>
                    ))}
                </div>
            )}

            <GoalModal
                show={showGoalModal}
                onHide={() => setShowGoalModal(false)}
                gruppo={gruppo}
                setGruppi={setGruppi}
                setMovimenti={setMovimenti}
                raccoltiAttuali={raccoltiGoal}
            />

            <GoalMovimentiModal
                show={showGoalMovimentiModal}
                onHide={() => setShowGoalMovimentiModal(false)}
                gruppo={gruppo}
                movimentiGruppo={movimentiGruppo}
                setMovimenti={setMovimenti}
            />
        </>
    );
}